package com.project.Event.Registration.Platform.payment;

import com.project.Event.Registration.Platform.model.RefundStatus;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@RestController
@RequestMapping("/api/webhooks")
@RequiredArgsConstructor
public class RazorpayWebhookController {

    private final RazorpayProperties properties;
    private final ObjectMapper objectMapper;
    private final WebhookEventRepository webhookEventRepository;
    private final PaymentSettlementService settlementService;

    @PostMapping("/razorpay")
    public ResponseEntity<String> handleWebhook(
            @RequestBody String rawBody,
            @RequestHeader(name = "X-Razorpay-Signature", required = false) String signature,
            @RequestHeader(name = "X-Razorpay-Event-Id", required = false) String eventId
    ) throws Exception {
        if (!RazorpaySignatureVerifier.verifyWebhookSignature(rawBody, signature, properties.webhookSecret())) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("Invalid webhook signature");
        }

        JsonNode root = objectMapper.readTree(rawBody);
        String event = root.path("event").asString("");

        if (eventId != null && !eventId.isBlank()) {
            try {
                webhookEventRepository.saveAndFlush(WebhookEvent.received(eventId, event));
            } catch (DataIntegrityViolationException duplicate) {
                return ResponseEntity.ok("Duplicate ignored");
            }
        }

        JsonNode payment = root.path("payload").path("payment").path("entity");
        String orderId = payment.path("order_id").asString(null);
        String paymentId = payment.path("id").asString(null);

        JsonNode refund = root.path("payload").path("refund").path("entity");
        String refundId = refund.path("id").asString(null);
        String refundedPaymentId = refund.path("payment_id").asString(paymentId);

        switch (event) {
            case "payment.captured", "order.paid" -> {
                if (orderId != null && paymentId != null)
                    settlementService.markPaymentSucceededIdempotent(orderId, paymentId);
            }
            case "payment.failed" -> {
                if (orderId != null) settlementService.markPaymentFailedIdempotent(orderId, paymentId);
            }
            case "refund.created" -> {
                if (refundedPaymentId != null)
                    settlementService.markRefundEventIdempotent(refundedPaymentId, refundId, RefundStatus.INITIATED);
            }
            case "refund.processed" -> {
                if (refundedPaymentId != null)
                    settlementService.markRefundEventIdempotent(refundedPaymentId, refundId, RefundStatus.COMPLETED);
            }
            case "refund.failed" -> {
                if (refundedPaymentId != null)
                    settlementService.markRefundEventIdempotent(refundedPaymentId, refundId, RefundStatus.FAILED);
            }
            default -> {
            }
        }
        return ResponseEntity.ok("OK");
    }
}