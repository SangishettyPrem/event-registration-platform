package com.project.Event.Registration.Platform.service;

import com.project.Event.Registration.Platform.exception.ExceptionUtils;
import com.project.Event.Registration.Platform.model.Event;
import com.project.Event.Registration.Platform.model.EventStatus;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.Instant;

@Service
@RequiredArgsConstructor
public class RegistrationAuthorizationService {
    public void validateRegistrationCancelEligibility(Event event, Instant now) {
        if (event.isDeleted()) {
            ExceptionUtils.notFound("Event not found", "EVENT_NOT_FOUND");
        }

        if (event.getStatus() != EventStatus.PUBLISHED) {
            ExceptionUtils.conflict("Event is not accepting cancellations", "CANCELLATION_NOT_ALLOWED");
        }

        if (!now.isBefore(event.getEndAt())) {
            ExceptionUtils.conflict("Event has already ended", "EVENT_ALREADY_ENDED");
        }
    }

    public void validateRegistrationEligibility(Event event) {
        Instant now = Instant.now();
        if (event.isDeleted()) {
            ExceptionUtils.notFound("Event not found", "EVENT_NOT_FOUND");
        }

        if (event.getRegisteredCount() >= event.getMaxCapacity()) {
            ExceptionUtils.conflict("Event has reached its maximum capacity. If want you can join the waitlist.", "EVENT_FULL");
        }

        if (event.getStatus() != EventStatus.PUBLISHED) {
            ExceptionUtils.conflict("Event is not accepting registrations", "REGISTRATION_NOT_ALLOWED");
        }

        if (now.isBefore(event.getRegistrationStartAt())) {
            ExceptionUtils.conflict("Registration has not started yet", "REGISTRATION_NOT_STARTED");
        }

        if (now.isAfter(event.getRegistrationEndAt())) {
            ExceptionUtils.conflict("Registration has already ended", "REGISTRATION_ALREADY_ENDED");
        }
    }

    public void validateWaitlistEligibility(Event event) {
        Instant now = Instant.now();
        if (event.isDeleted()) {
            ExceptionUtils.notFound("Event not found", "EVENT_NOT_FOUND");
        }

        if (event.getRegisteredCount() < event.getMaxCapacity()) {
            ExceptionUtils.conflict("Event has available spots. Please register directly instead of joining the waitlist.", "WAITLIST_NOT_NEEDED");
        }

        if (event.getStatus() != EventStatus.PUBLISHED) {
            ExceptionUtils.conflict("Event is not accepting waitlist registrations", "WAITLIST_NOT_ALLOWED");
        }

        if (now.isBefore(event.getRegistrationStartAt())) {
            ExceptionUtils.conflict("Waitlist registration has not started yet", "WAITLIST_REGISTRATION_NOT_STARTED");
        }

        if (now.isAfter(event.getRegistrationEndAt())) {
            ExceptionUtils.conflict("Waitlist registration has already ended", "WAITLIST_REGISTRATION_ALREADY_ENDED");
        }
    }
}
