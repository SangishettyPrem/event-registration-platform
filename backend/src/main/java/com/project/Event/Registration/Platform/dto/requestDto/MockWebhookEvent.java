package com.project.Event.Registration.Platform.dto.requestDto;

public record MockWebhookEvent(
        String eventType,          // "payment.succeeded" or "payment.failed"
        String providerOrderId,
        String providerPaymentId
) {
}