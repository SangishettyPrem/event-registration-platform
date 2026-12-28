package com.project.Event.Registration.Platform.service;

import com.project.Event.Registration.Platform.payment.IdempotencyKey;
import com.project.Event.Registration.Platform.payment.IdempotencyKeyRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.ObjectMapper;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HexFormat;
import java.util.Optional;
import java.util.function.Supplier;

@Service
@RequiredArgsConstructor
public class IdempotencyService {

    private final IdempotencyKeyRepository idempotencyKeyRepository;
    private final ObjectMapper objectMapper;

    @Transactional
    public <T> ResponseEntity<T> execute(
            String key,
            Long userId,
            String endpoint,
            String canonicalPayload,
            Class<T> responseType,
            Supplier<T> action) {
        if (key == null || key.isBlank()) {
            return ResponseEntity.ok(action.get());
        }

        String normalizedKey = key.trim();
        String requestHash = sha256Hex(canonicalPayload);

        Optional<IdempotencyKey> existing =
                idempotencyKeyRepository.findByIdempotencyKeyAndUserIdAndEndpoint(normalizedKey, userId, endpoint);

        if (existing.isPresent()) {
            return replayOrConflict(existing.get(), requestHash, responseType);
        }
        T result = action.get();
        try {
            String json = objectMapper.writeValueAsString(result);
            idempotencyKeyRepository.saveAndFlush(
                    IdempotencyKey.create(normalizedKey, userId, endpoint, requestHash, json, 200)
            );
        } catch (DataIntegrityViolationException race) {
            IdempotencyKey winner = idempotencyKeyRepository
                    .findByIdempotencyKeyAndUserIdAndEndpoint(normalizedKey, userId, endpoint)
                    .orElseThrow(() -> race);
            return replayOrConflict(winner, requestHash, responseType);
        } catch (Exception ex) {
            throw new IllegalStateException("Failed to serialize idempotent response", ex);
        }
        return ResponseEntity.ok(result);
    }

    private <T> ResponseEntity<T> replayOrConflict(
            IdempotencyKey record, String requestHash, Class<T> responseType
    ) {
        if (!record.getRequestHash().equals(requestHash)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Idempotency-Key reused with a different request payload"
            );
        }
        try {
            T body = objectMapper.readValue(record.getResponseBody(), responseType);
            return ResponseEntity.status(record.getHttpStatus())
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(body);
        } catch (Exception ex) {
            throw new IllegalStateException("Failed to replay idempotent response", ex);
        }

    }

    private String sha256Hex(String value) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(digest.digest(value.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception ex) {
            throw new IllegalStateException("SHA-256 unavailable", ex);
        }
    }
}
