package com.project.Event.Registration.Platform.payment;

import com.project.Event.Registration.Platform.dto.responseDto.InitiateOrderResponse;
import com.project.Event.Registration.Platform.dto.responseDto.PageResponse;
import com.project.Event.Registration.Platform.dto.responseDto.PaymentResponse;
import com.project.Event.Registration.Platform.exception.ExceptionUtils;
import com.project.Event.Registration.Platform.security.SecurityUtils;
import com.project.Event.Registration.Platform.service.IdempotencyService;
import com.project.Event.Registration.Platform.service.PaymentService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/payments")
public class PaymentController {
    private final PaymentService paymentService;
    private final RazorpayProperties properties;
    private final PaymentSettlementService settlementService;
    private final IdempotencyService idempotencyService;
    private final SecurityUtils securityUtils;

    @PostMapping("/initiate/{registrationId}")
    @PreAuthorize("hasRole('ATTENDEE')")
    public ResponseEntity<InitiateOrderResponse> initiatePayment(@PathVariable Long registrationId,
                                                                 @RequestHeader(name = "Idempotency-Key", required = false)
                                                                 String idempotencyKey) {
        Long userId = securityUtils.getCurrentUserId();
        String endpoint = "POST:/api/payments/initiate/" + registrationId;
        String canonicalPayload = "registrationId=" + registrationId + "|userId=" + userId;

        return idempotencyService.execute(
                idempotencyKey,
                userId,
                endpoint,
                canonicalPayload,
                InitiateOrderResponse.class,
                () -> settlementService.initiate(registrationId)
        );
    }


    @GetMapping("/me")
    @PreAuthorize("hasRole('ATTENDEE')")
    public ResponseEntity<PageResponse<PaymentResponse>> getMyPayments(
            @PageableDefault(size = 10, page = 0, sort = "createdAt", direction = Sort.Direction.DESC) Pageable
                    pageable) {
        return ResponseEntity.ok(paymentService.getMyPayments(pageable));
    }

    @PostMapping("/razorpay/verify")
    public ResponseEntity<VerifyResponse> verify(@Valid @RequestBody VerifyRequest request) {
        boolean valid = RazorpaySignatureVerifier
                .verifyCheckoutSignature(request.razorpayOrderId(),
                        request.razorpayPaymentId(),
                        request.razorpaySignature(),
                        properties.keySecret());

        if (!valid) {
            ExceptionUtils.badRequest("Invalid Razorpay signature", "razorpay.invalid.signature");
        }
        settlementService
                .markPaymentSucceededIdempotent(
                        request.razorpayOrderId(),
                        request.razorpayPaymentId()
                );
        return ResponseEntity.ok(new VerifyResponse("CONFIRMED", request.razorpayOrderId()));
    }

    public record VerifyRequest(
            @NotBlank(message = "Razorpay order ID is required") String razorpayOrderId,
            @NotBlank(message = "Razorpay payment ID is required") String razorpayPaymentId,
            @NotBlank(message = "Razorpay signature is required") String razorpaySignature) {
    }

    public record VerifyResponse(String status,
                                 String providerOrderId) {
    }
}