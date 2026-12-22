package com.project.Event.Registration.Platform.service;

import com.project.Event.Registration.Platform.model.Event;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.time.temporal.ChronoUnit;

@Component
@RequiredArgsConstructor
public class ReservationExpiryPolicy {

    @Value("${app.reservation.direct-expiry-minutes:15}")
    private long directExpiryMinutes;

    @Value("${app.reservation.waitlist-expiry-hours:24}")
    private long waitlistExpiryHours;

    public Instant calculateDirectExpiry(Event event, Instant now) {
        return capAtDeadline(now.plus(directExpiryMinutes, ChronoUnit.MINUTES), event);
    }

    public Instant calculateWaitlistExpiry(Event event, Instant now) {
        return capAtDeadline(now.plus(waitlistExpiryHours, ChronoUnit.HOURS), event);
    }

    public Instant capAtDeadline(Instant expiryTime, Event event) {
        Instant deadline = event.getRegistrationEndAt();
        if (deadline != null && expiryTime.isAfter(deadline)) {
            return deadline;
        }
        return expiryTime;
    }
}
