package com.project.Event.Registration.Platform.dto.responseDto;

import com.project.Event.Registration.Platform.model.Event;
import com.project.Event.Registration.Platform.model.RegistrationStatus;

import java.time.Instant;

public record RegistrationResponse(
        Long id,
        EventSummaryResponse  event,
        RegistrationStatus status,
        Instant registeredAt,
        Instant cancelledAt,
        Instant expiresAt
) {
}
