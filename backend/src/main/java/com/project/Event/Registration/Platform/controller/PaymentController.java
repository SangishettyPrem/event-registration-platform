package com.project.Event.Registration.Platform.controller;

import com.project.Event.Registration.Platform.dto.responseDto.PageResponse;
import com.project.Event.Registration.Platform.dto.responseDto.PaymentInitiateResponse;
import com.project.Event.Registration.Platform.dto.responseDto.PaymentResponse;
import com.project.Event.Registration.Platform.payment.PaymentService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/payments")
public class PaymentController {

    private final PaymentService paymentService;

    @PostMapping("/initiate/{registrationId}")
    @PreAuthorize("hasRole('ATTENDEE')")
    public ResponseEntity<PaymentInitiateResponse> initiatePayment(@PathVariable Long registrationId) {
        return ResponseEntity.status(HttpStatus.CREATED).body(paymentService.initiatePayment(registrationId));
    }

    @GetMapping("/me")
    @PreAuthorize("hasRole('ATTENDEE')")
    public ResponseEntity<PageResponse<PaymentResponse>> getMyPayments(
            @PageableDefault(size = 10, page = 0, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable) {
        return ResponseEntity.ok(paymentService.getMyPayments(pageable));
    }

    @PostMapping("/{paymentId}/refund")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<PaymentResponse> refundPayment(@PathVariable Long paymentId) {
        return ResponseEntity.ok(paymentService.refundPayment(paymentId));
    }
}