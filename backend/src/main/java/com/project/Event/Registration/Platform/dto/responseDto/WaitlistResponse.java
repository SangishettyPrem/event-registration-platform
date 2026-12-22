package com.project.Event.Registration.Platform.dto.responseDto;

import com.project.Event.Registration.Platform.model.WaitlistStatus;

import java.time.Instant;

public record WaitlistResponse(
        Long id,
        EventSummary event,
        WaitlistStatus status,
        Instant createdAt
) {
    public record EventSummary(Long id, String title, String description) {
    }
}
