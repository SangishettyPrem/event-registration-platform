package com.project.Event.Registration.Platform.dto.responseDto;

import com.project.Event.Registration.Platform.model.OrganizerApplicationStatus;

import java.time.Instant;

public record
OrganizerApplicationResponse(
        Long id,
        Long organizerId,
        String organizationName,
        String description,
        String mobileNumber,
        String websiteUrl,
        Long reviewedById,
        String rejectionReason,
        OrganizerApplicationStatus status,
        Instant reviewedAt,
        Instant createdAt,
        Instant updatedAt
) {
}
