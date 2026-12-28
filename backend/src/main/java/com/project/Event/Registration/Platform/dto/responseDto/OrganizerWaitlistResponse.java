package com.project.Event.Registration.Platform.dto.responseDto;

import com.project.Event.Registration.Platform.model.WaitlistStatus;

import java.time.Instant;

public record OrganizerWaitlistResponse(
        Long waitlistId,
        String attendeeName,
        String attendeeEmail,
        WaitlistStatus status,
        Instant promotedAt,
        Instant cancelledAt
) {
}
