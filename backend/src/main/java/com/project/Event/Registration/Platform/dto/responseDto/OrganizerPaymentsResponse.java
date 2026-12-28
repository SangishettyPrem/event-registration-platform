package com.project.Event.Registration.Platform.dto.responseDto;

import com.project.Event.Registration.Platform.model.PaymentProvider;
import com.project.Event.Registration.Platform.model.PaymentStatus;

import java.math.BigDecimal;
import java.time.Instant;

public record OrganizerPaymentsResponse(
        String providerOrderId,
        String attendeeName,
        String attendeeEmail,
        String currency,
        BigDecimal amount,
        PaymentProvider provider,
        PaymentStatus status,
        Instant paidAt
) {
}
