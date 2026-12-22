package com.project.Event.Registration.Platform.mapper;

import com.project.Event.Registration.Platform.dto.requestDto.OrganizerApplicationRequest;
import com.project.Event.Registration.Platform.dto.responseDto.OrganizerApplicationResponse;
import com.project.Event.Registration.Platform.model.OrganizerApplication;
import com.project.Event.Registration.Platform.model.User;
import org.springframework.stereotype.Component;

import java.time.Instant;

@Component
public class OrganizerApplicationMapper {
    public OrganizerApplication toEntity(OrganizerApplicationRequest request, User organizer) {
        OrganizerApplication organizerApplication = new OrganizerApplication();

        organizerApplication.setOrganizationName(request.organizationName());
        organizerApplication.setDescription(request.description());
        organizerApplication.setMobileNumber(request.mobileNumber());
        organizerApplication.setWebsiteUrl(request.websiteUrl());
        organizerApplication.setOrganizer(organizer);
        organizerApplication.setCreatedAt(Instant.now());
        organizerApplication.setUpdatedAt(Instant.now());

        return organizerApplication;
    }

    public OrganizerApplicationResponse toResponse(OrganizerApplication application) {

        return new OrganizerApplicationResponse(application.getId(), application.getOrganizer().getId(), application.getOrganizationName(), application.getDescription(), application.getMobileNumber(), application.getWebsiteUrl(), application.getReviewedBy() != null ? application.getReviewedBy().getId() : null, application.getRejectionReason(), application.getStatus(), application.getReviewedAt(), application.getCreatedAt(), application.getUpdatedAt());
    }
}
