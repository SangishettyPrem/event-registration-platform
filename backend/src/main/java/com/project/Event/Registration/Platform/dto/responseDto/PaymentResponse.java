package com.project.Event.Registration.Platform.dto.responseDto;

import com.project.Event.Registration.Platform.model.PaymentProvider;
import com.project.Event.Registration.Platform.model.PaymentStatus;

import java.math.BigDecimal;
import java.time.Instant;

public record PaymentResponse(
        Long id,
        Long registrationId,
        Long eventId,
        String eventTitle,
        BigDecimal amount,
        String currency,
        PaymentProvider provider,
        String providerOrderId,
        String providerPaymentId,
        PaymentStatus status,
        Instant createdAt
) {
}