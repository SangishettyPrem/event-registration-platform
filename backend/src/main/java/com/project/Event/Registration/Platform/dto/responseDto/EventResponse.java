package com.project.Event.Registration.Platform.dto.responseDto;

import com.project.Event.Registration.Platform.model.EventCategory;
import com.project.Event.Registration.Platform.model.EventStatus;
import com.project.Event.Registration.Platform.model.RegistrationStatus;
import com.project.Event.Registration.Platform.model.WaitlistStatus;

import java.math.BigDecimal;
import java.time.Instant;

public record EventResponse(
        Long id,
        String title,
        String description,
        EventCategory category,
        String venue,
        OrganizerSummary organizer,
        MyRegistrationSummary myRegistration,
        MyWaitlistSummary myWaitlist,
        Instant startAt,
        Instant endAt,
        Instant registrationStartAt,
        Instant registrationEndAt,
        Integer maxCapacity,
        BigDecimal ticketPrice,
        String currency,
        EventStatus status,
        boolean registrationOpen,
        Instant publishedAt,
        Instant cancelledAt,
        String cancellationReason,
        Integer registeredCount,
        Instant createdAt,
        Instant updatedAt,
        Long version
) {
    public record OrganizerSummary(Long id, String name) {
    }

    public record MyRegistrationSummary(Long registrationId,
                                        RegistrationStatus status,
                                        Instant registeredAt,
                                        Instant expiresAt,
                                        Instant cancelledAt) {
    }

    public record MyWaitlistSummary(Long waitlistId,
                                    WaitlistStatus status,
                                    Instant promotedAt,
                                    Instant cancelledAt
    ) {
    }
}
