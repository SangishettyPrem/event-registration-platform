package com.project.Event.Registration.Platform.dto.responseDto;

import com.project.Event.Registration.Platform.model.RegistrationStatus;

import java.math.BigDecimal;
import java.time.Instant;

public record OrganizerRegistrationResponse(
        Long registrationId,
        String attendeeName,
        String attendeeEmail,
        RegistrationStatus status,
        Instant registeredAt,
        Instant cancelledAt,
        Instant expiresAt,
        BigDecimal amountPaid
) {
}
