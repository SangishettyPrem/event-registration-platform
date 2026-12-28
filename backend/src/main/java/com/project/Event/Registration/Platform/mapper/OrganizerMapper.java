package com.project.Event.Registration.Platform.mapper;

import com.project.Event.Registration.Platform.dto.requestDto.OrganizerApplicationRequest;
import com.project.Event.Registration.Platform.dto.responseDto.OrganizerApplicationResponse;
import com.project.Event.Registration.Platform.dto.responseDto.OrganizerPaymentsResponse;
import com.project.Event.Registration.Platform.dto.responseDto.OrganizerRegistrationResponse;
import com.project.Event.Registration.Platform.dto.responseDto.OrganizerWaitlistResponse;
import com.project.Event.Registration.Platform.model.*;
import org.springframework.stereotype.Component;

import java.time.Instant;

@Component
public class OrganizerMapper {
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

    public OrganizerRegistrationResponse toOrganizerRegistrationResponse(User user, Registration registration) {
        return new OrganizerRegistrationResponse(
                registration.getId(),
                user.getName(),
                user.getEmail(),
                registration.getStatus(),
                registration.getRegisteredAt(),
                registration.getCancelledAt(),
                registration.getExpiresAt(),
                registration.getEvent().getTicketPrice()
        );
    }

    public OrganizerWaitlistResponse toOrganizerWaitlistResponse(User user, Waitlist waitlist) {
        return new OrganizerWaitlistResponse(
                waitlist.getId(),
                user.getName(),
                user.getEmail(),
                waitlist.getStatus(),
                waitlist.getPromotedAt(),
                waitlist.getCancelledAt()
        );
    }

    public OrganizerPaymentsResponse toOrganizerWaitlistResponseForPayment(User user, Payment payment) {
        return new OrganizerPaymentsResponse(
                payment.getProviderOrderId(),
                user.getName(),
                user.getEmail(),
                payment.getCurrency(),
                payment.getAmount(),
                payment.getProvider(),
                payment.getStatus(),
                payment.getCreatedAt()
        );
    }
}
