package com.project.Event.Registration.Platform.payment;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface IdempotencyKeyRepository extends JpaRepository<IdempotencyKey, Long> {

    Optional<IdempotencyKey> findByIdempotencyKeyAndUserIdAndEndpoint(String idempotencyKey, Long userId, String endpoint);
}
