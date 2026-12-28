package com.project.Event.Registration.Platform.payment;

import jakarta.persistence.*;
import lombok.Getter;

import java.time.Instant;

@Entity
@Table(name = "idempotency_keys",
        uniqueConstraints = @UniqueConstraint(
                name = "uq_idem_key_user_endpoint",
                columnNames = {"idempotency_key", "user_id", "endpoint"}
        ))
@Getter
public class IdempotencyKey {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "idempotency_key", nullable = false, length = 128)
    private String idempotencyKey;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(name = "endpoint", nullable = false, length = 160)
    private String endpoint;

    @Column(name = "request_hash", nullable = false, length = 64)
    private String requestHash;

    @Column(name = "response_body", nullable = false, columnDefinition = "TEXT")
    private String responseBody;

    @Column(name = "http_status", nullable = false)
    private int httpStatus;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    protected IdempotencyKey() {
    }

    public static IdempotencyKey create(
            String key, Long userId, String endpoint, String requestHash, String responseBody, int httpStatus
    ) {
        IdempotencyKey record = new IdempotencyKey();
        record.idempotencyKey = key;
        record.userId = userId;
        record.endpoint = endpoint;
        record.requestHash = requestHash;
        record.responseBody = responseBody;
        record.httpStatus = httpStatus;
        record.createdAt = Instant.now();
        return record;
    }
}
