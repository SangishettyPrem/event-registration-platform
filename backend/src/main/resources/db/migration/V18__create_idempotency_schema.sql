DELETE FROM flyway_schema_history WHERE version = '18' AND success = 0;

CREATE TABLE idempotency_keys (
    id BIGINT PRIMARY KEY,
    idempotency_key VARCHAR(128) NOT NULL,
    user_id BIGINT NOT NULL,
    endpoint VARCHAR(160) NOT NULL,
    request_hash VARCHAR(64) NOT NULL,
    response_body TEXT NOT NULL,
    http_status INT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_idem_key_user_endpoint UNIQUE (idempotency_key, user_id, endpoint)
    );
