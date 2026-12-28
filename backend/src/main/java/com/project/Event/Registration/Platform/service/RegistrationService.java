package com.project.Event.Registration.Platform.service;

import com.project.Event.Registration.Platform.dto.responseDto.PageResponse;
import com.project.Event.Registration.Platform.dto.responseDto.RegistrationResponse;
import com.project.Event.Registration.Platform.exception.ExceptionUtils;
import com.project.Event.Registration.Platform.mapper.RegistrationMapper;
import com.project.Event.Registration.Platform.model.*;
import com.project.Event.Registration.Platform.payment.RazorpayPaymentGateway;
import com.project.Event.Registration.Platform.repository.EventRepository;
import com.project.Event.Registration.Platform.repository.PaymentRepository;
import com.project.Event.Registration.Platform.repository.RegistrationRepository;
import com.project.Event.Registration.Platform.repository.WaitlistRepository;
import com.project.Event.Registration.Platform.security.SecurityUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;

@Service
@RequiredArgsConstructor
public class RegistrationService {
    private final EventRepository eventRepository;
    private final SecurityUtils securityUtils;
    private final RegistrationRepository registrationRepository;
    private final RegistrationMapper registrationMapper;
    private final WaitlistRepository waitlistRepository;
    private final RegistrationAuthorizationService registrationAuthorizationService;
    private final ReservationExpiryPolicy reservationExpiryPolicy;
    private final RazorpayPaymentGateway paymentGateway;
    private final PaymentRepository paymentRepository;

    @Transactional
    public RegistrationResponse registerForEvent(Long eventId) {
        User currentUser = securityUtils.getCurrentUser();

        if (!currentUser.getRole().equals(UserRole.ATTENDEE)) {
            ExceptionUtils.forbidden("Only attendees can register for events.", "REGISTRATION_FORBIDDEN");
        }
        Event event = eventRepository.findByIdForUpdate(eventId).orElse(null);
        if (event == null) {
            ExceptionUtils.notFound("Event not found", "EVENT_NOT_FOUND");
        }

        registrationAuthorizationService.validateRegistrationEligibility(event);

        Registration registration = registrationRepository
                .findByEventIdAndUserIdForUpdate(eventId, currentUser.getId())
                .orElse(null);

        if (registration != null) {
            if (registration.getStatus().equals(RegistrationStatus.CONFIRMED)) {
                ExceptionUtils.conflict("User is already registered for this event", "ALREADY_REGISTERED");
            } else if (registration.getStatus().equals(RegistrationStatus.PENDING_PAYMENT)) {
                ExceptionUtils.conflict("User has a pending payment for this event", "PENDING_PAYMENT");
            } else if (registration.getStatus().equals(RegistrationStatus.CANCELLED) || registration.getStatus().equals(RegistrationStatus.EXPIRED)) {
                Registration savedRegistration = saveRegistration(event, registration);
                return registrationMapper.toResponse(savedRegistration);
            } else {
                ExceptionUtils.conflict("Registration cannot be processed with the current status", "INVALID_REGISTRATION_STATUS");
            }
        }

        Registration newRegistration = new Registration();
        newRegistration.setUser(currentUser);
        Registration savedRegistration = saveRegistration(event, newRegistration);

        return registrationMapper.toResponse(savedRegistration);
    }

    @Transactional
    public RegistrationResponse cancelRegistration(Long eventId) {
        User currentUser = securityUtils.getCurrentUser();
        Instant now = Instant.now();

        Event event = eventRepository.findByIdForUpdate(eventId).orElse(null);
        if (event == null) {
            ExceptionUtils.notFound("Event not found", "EVENT_NOT_FOUND");
        }

        if (currentUser.getRole() != UserRole.ATTENDEE) {
            ExceptionUtils.forbidden("Only attendees can cancel registrations.", "CANCELLATION_FORBIDDEN");
        }

        Registration registration = registrationRepository
                .findByEventIdAndUserId(event.getId(), currentUser.getId())
                .orElse(null);

        if (registration == null) {
            ExceptionUtils.notFound("Registration not found", "REGISTRATION_NOT_FOUND");
        }

        if (registration.getStatus() == RegistrationStatus.CANCELLED ||
                registration.getStatus() == RegistrationStatus.EXPIRED) {
            ExceptionUtils.conflict("Registration is already cancelled", "REGISTRATION_ALREADY_CANCELLED");
        }

        registrationAuthorizationService.validateRegistrationCancelEligibility(event, now);

        boolean wasConfirmedPaid = Registration
                .isPaidEvent(event.getTicketPrice()) && registration.getStatus() == RegistrationStatus.CONFIRMED;

        registration.setStatus(RegistrationStatus.CANCELLED);
        registration.setCancelledAt(now);
        registration.setExpiresAt(null);
        registrationRepository.save(registration);

        if (wasConfirmedPaid) {
            Payment payment = paymentRepository
                    .findByRegistrationIdAndStatus(registration.getId(), PaymentStatus.SUCCEEDED).orElse(null);

            if (payment != null && payment.getStatus() != PaymentStatus.REFUNDED) {
                paymentGateway.refundPayment(payment.getProviderPaymentId(),
                        payment.getAmount(),
                        "User cancelled registration",
                        "");
                payment.setStatus(PaymentStatus.REFUNDED);
                paymentRepository.save(payment);
            }
        }

        Waitlist waitlist = waitlistRepository
                .findFirstByEventIdAndStatusOrderByCreatedAtAsc(event.getId(), WaitlistStatus.WAITING).orElse(null);

        if (waitlist == null) {
            int updated = eventRepository.decrementRegisteredCount(event.getId());
            if (updated == 0) {
                ExceptionUtils.conflict("Event has no registered attendees to cancel", "NO_REGISTERED_ATTENDEES");
            }
            return registrationMapper.toResponse(registration);
        }
        waitlist.setStatus(WaitlistStatus.PROMOTED);
        waitlist.setPromotedAt(now);
        waitlistRepository.save(waitlist);

        // Create a new registration for the first user in the waitlist and set its status to CONFIRMED
        Registration promotedRegistration = registrationRepository.findByEventIdAndUserId(event.getId(), waitlist.getUser().getId()).orElseGet(() -> {
            Registration reg = new Registration();
            reg.setUser(waitlist.getUser());
            reg.setEvent(event);
            return reg;
        });

        if (Registration.isPaidEvent(event.getTicketPrice())) {
            promotedRegistration.setStatus(RegistrationStatus.PENDING_PAYMENT);
            promotedRegistration.setExpiresAt(reservationExpiryPolicy.calculateWaitlistExpiry(event, now));
        } else {
            promotedRegistration.setStatus(RegistrationStatus.CONFIRMED);
            promotedRegistration.setExpiresAt(null);
        }

        promotedRegistration.setRegisteredAt(now);
        promotedRegistration.setCancelledAt(null);
        registrationRepository.save(promotedRegistration);

        // If current user is once promoted, make sure to current user not to be in the waitlist again.
        waitlistRepository.findByEventIdAndUserId(eventId, currentUser.getId()).ifPresent(w -> {
            System.out.println("Hello world");
            w.setStatus(WaitlistStatus.CANCELLED);
            w.setCancelledAt(now);
            w.setPromotedAt(null);
            waitlistRepository.save(w);
        });

        return registrationMapper.toResponse(registration);
    }

    @Transactional(readOnly = true)
    public PageResponse<RegistrationResponse> getMyRegistrations(Pageable pageable) {
        User currentUser = securityUtils.getCurrentUser();
        Page<RegistrationResponse> registrationsPage = registrationRepository.findAllByUserId(currentUser.getId(), pageable).map(registrationMapper::toResponse);

        return PageResponse.from(registrationsPage);
    }

    private Registration saveRegistration(Event event, Registration registration) {
        Instant now = Instant.now();
        if (Registration.isPaidEvent(event.getTicketPrice())) {
            registration.setStatus(RegistrationStatus.PENDING_PAYMENT);
            registration.setExpiresAt(reservationExpiryPolicy.calculateDirectExpiry(event, now));
        } else {
            registration.setStatus(RegistrationStatus.CONFIRMED);
            registration.setExpiresAt(null);
        }

        // 2. Update registration information
        registration.setEvent(event);
        registration.setRegisteredAt(Instant.now());
        registration.setCancelledAt(null);

        // 3. Reserve event capacity
        event.reserveSeat();
        // 4. Save the registration
        return registrationRepository.save(registration);
    }
}
