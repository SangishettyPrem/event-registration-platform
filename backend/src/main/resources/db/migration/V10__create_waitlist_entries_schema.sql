CREATE TABLE waitlist_entries
(
    id           BIGINT      NOT NULL PRIMARY KEY,
    event_id     BIGINT      NOT NULL,
    user_id      BIGINT      NOT NULL,
    status       VARCHAR(20) NOT NULL,
    created_at   TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    promoted_at  TIMESTAMP NULL,
    cancelled_at TIMESTAMP NULL,

    CONSTRAINT fk_event FOREIGN KEY (event_id) REFERENCES events (id),
    CONSTRAINT fk_waitlist_user FOREIGN KEY (user_id) REFERENCES users (id),
    CONSTRAINT uq_waitlist_event_user UNIQUE (event_id, user_id)
);

CREATE INDEX idx_waitlist_fifo ON waitlist_entries (event_id, status, created_at);