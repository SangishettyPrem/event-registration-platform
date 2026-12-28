package com.project.Event.Registration.Platform.dto.responseDto;

public record InitiateOrderResponse(
        String providerOrderId,
        long amountPaise,
        String currency,
        String keyId,
        Long registrationId) {
}