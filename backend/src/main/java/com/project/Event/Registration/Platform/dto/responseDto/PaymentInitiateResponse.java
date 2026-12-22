package com.project.Event.Registration.Platform.dto.responseDto;

import com.project.Event.Registration.Platform.model.PaymentProvider;
import com.project.Event.Registration.Platform.model.PaymentStatus;

import java.math.BigDecimal;
import java.time.Instant;

public record PaymentInitiateResponse(
        Long paymentId,
        Long registrationId,
        String providerOrderId,
        String checkoutUrl,
        BigDecimal amount,
        String currency,
        PaymentProvider provider,
        PaymentStatus status,
        Instant expiresAt
) {
}