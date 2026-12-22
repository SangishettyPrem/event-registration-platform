package com.project.Event.Registration.Platform.controller;

import com.project.Event.Registration.Platform.payment.PaymentService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/webhooks")
public class PaymentWebhookController {

    private final PaymentService paymentService;

    @PostMapping("/payments")
    public ResponseEntity<Void> handlePaymentWebhook(
            @RequestBody byte[] rawPayload,
            @RequestHeader(value = "X-Webhook-Signature", required = false) String signature) {
        paymentService.processWebhook(rawPayload, signature);
        return ResponseEntity.ok().build();
    }
}