ALTER TABLE events
    ADD COLUMN registered_count INT NOT NULL DEFAULT 0,
ADD CONSTRAINT chk_events_capacity CHECK (registered_count >= 0 && registered_count <= max_capacity);

CREATE TABLE registrations
(
    id            BIGINT PRIMARY KEY AUTO_INCREMENT,
    event_id      BIGINT      NOT NULL,
    user_id       BIGINT      NOT NULL,
    status        VARCHAR(30) NOT NULL,
    registered_at TIMESTAMP            DEFAULT CURRENT_TIMESTAMP,
    cancelled_at  TIMESTAMP,
    created_at    TIMESTAMP            DEFAULT CURRENT_TIMESTAMP,
    version       BIGINT      NOT NULL DEFAULT 0,

    CONSTRAINT fk_registrations_event_id FOREIGN KEY (event_id) REFERENCES events (id) ON DELETE CASCADE,
    CONSTRAINT fk_registrations_user_id FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT uq_registrations_event_user UNIQUE (event_id, user_id)
);

CREATE INDEX idx_registrations_user_status ON registrations (user_id, status);
CREATE INDEX idx_registrations_event_status ON registrations (event_id, status);
