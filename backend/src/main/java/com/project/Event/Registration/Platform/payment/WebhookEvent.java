package com.project.Event.Registration.Platform.payment;

import jakarta.persistence.*;

import java.time.Instant;

@Entity
@Table(name = "webhook_events")
public class WebhookEvent {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "event_id", nullable = false, unique = true, length = 128)
    private String eventId;

    @Column(name = "event_type", nullable = false, length = 64)
    private String eventType;

    @Column(name = "received_at", nullable = false, updatable = false)
    private Instant receivedAt;

    protected WebhookEvent() {
    }

    public static WebhookEvent received(String eventId, String eventType) {
        WebhookEvent e = new WebhookEvent();
        e.eventId = eventId;
        e.eventType = eventType;
        e.receivedAt = Instant.now();
        return e;
    }
}