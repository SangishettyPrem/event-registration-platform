package com.project.Event.Registration.Platform.dto.responseDto;

import com.project.Event.Registration.Platform.model.EventStatus;

import java.math.BigDecimal;
import java.time.Instant;

public record EventSummaryResponse(
        Long id,
        String title,
        BigDecimal ticketPrice,
        EventStatus status,
        Integer maxCapacity,
        Integer registeredCount,
        Integer availableCapacity,
        Instant registrationStartAt,
        Instant registrationEndAt
) {
}
