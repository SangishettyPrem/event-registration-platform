package com.project.Event.Registration.Platform.scheduler;

import com.project.Event.Registration.Platform.model.RegistrationStatus;
import com.project.Event.Registration.Platform.repository.RegistrationRepository;
import com.project.Event.Registration.Platform.service.ReservationExpiryService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
@RequiredArgsConstructor
@Slf4j
public class ReservationExpiryScheduler {
    private final RegistrationRepository registrationRepository;
    private final ReservationExpiryService reservationExpiryService;

    @Scheduled(fixedDelayString = "${app.scheduler.reservation-expiry-delay-ms:60000}")
    public void releaseExpiredReservations() {
        List<Long> expiredIds = registrationRepository.findExpiredRegistrationIds(
                RegistrationStatus.PENDING_PAYMENT,
                java.time.Instant.now()
        );

        for (Long registrationId : expiredIds) {
            try {
                reservationExpiryService.expireReservation(registrationId);
            } catch (Exception e) {
                log.error("Error expiring reservation for registrationId {}: {}", registrationId, e.getMessage(), e);
            }
        }
    }
}
