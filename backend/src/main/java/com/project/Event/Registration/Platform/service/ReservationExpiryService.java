package com.project.Event.Registration.Platform.service;

import com.project.Event.Registration.Platform.model.*;
import com.project.Event.Registration.Platform.repository.EventRepository;
import com.project.Event.Registration.Platform.repository.RegistrationRepository;
import com.project.Event.Registration.Platform.repository.WaitlistRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;

@Service
@RequiredArgsConstructor
public class ReservationExpiryService {
    private final RegistrationRepository registrationRepository;
    private final EventRepository eventRepository;
    private final WaitlistRepository waitlistRepository;
    private final ReservationExpiryPolicy reservationExpiryPolicy;

    @Transactional
    public void expireReservation(Long registrationId) {
        Registration registration = registrationRepository.findById(registrationId).orElse(null);
        if (registration == null || registration.getStatus() != RegistrationStatus.PENDING_PAYMENT) {
            return;
        }

        Instant now = Instant.now();

        Event event = eventRepository.findByIdForUpdate(registration.getEvent().getId()).orElse(null);
        if (event == null) {
            return;
        }

        if (registration.getStatus() != RegistrationStatus.PENDING_PAYMENT || registration.getExpiresAt() == null || registration.getExpiresAt().isAfter(now)) {
            return;
        }

        registration.setStatus(RegistrationStatus.EXPIRED);
        registration.setExpiresAt(null);
        registrationRepository.save(registration);

        Waitlist nextInLine = waitlistRepository
                .findFirstByEventIdAndStatusOrderByCreatedAtAsc(event.getId(),
                        WaitlistStatus.WAITING).orElse(null);
        if (nextInLine == null) {
            if (event.getRegisteredCount() > 0) {
                event.setRegisteredCount(event.getRegisteredCount() - 1);
            }
            return;
        }

        nextInLine.setStatus(WaitlistStatus.PROMOTED);
        nextInLine.setPromotedAt(now);
        nextInLine.setCancelledAt(null);
        waitlistRepository.save(nextInLine);

        Registration promotedReg = registrationRepository.findByEventIdAndUserId(event.getId(), nextInLine.getUser().getId()).orElseGet(() -> {
            Registration reg = new Registration();
            reg.setUser(nextInLine.getUser());
            reg.setEvent(event);

            return reg;
        });

        boolean isPaid = Registration.isPaidEvent(event.getTicketPrice());

        promotedReg.setExpiresAt(isPaid ? reservationExpiryPolicy.calculateWaitlistExpiry(event, now) : null);
        promotedReg.setStatus(isPaid ? RegistrationStatus.PENDING_PAYMENT : RegistrationStatus.CONFIRMED);
        promotedReg.setRegisteredAt(now);
        promotedReg.setCancelledAt(null);
        registrationRepository.save(promotedReg);
    }
}
