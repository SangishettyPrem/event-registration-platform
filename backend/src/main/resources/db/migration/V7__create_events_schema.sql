DROP TABLE IF EXISTS events;

CREATE TABLE events
(
    id                    BIGINT PRIMARY KEY AUTO_INCREMENT,
    organizer_id          BIGINT         NOT NULL,
    created_by            BIGINT         NOT NULL,
    title                 VARCHAR(200)   NOT NULL,
    description           TEXT           NOT NULL,
    category              VARCHAR(100)   NOT NULL,
    venue                 VARCHAR(255)   NOT NULL,
    start_at              DATETIME(6) NOT NULL,
    end_at                DATETIME(6) NOT NULL,
    registration_start_at DATETIME(6) NOT NULL,
    registration_end_at   DATETIME(6) NOT NULL,
    max_capacity          INT            NOT NULL,
    ticket_price          DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    status                ENUM('DRAFT', 'PUBLISHED' , 'ONGOING', 'CANCELLED', 'COMPLETED') NOT NULL DEFAULT 'DRAFT',
    published_at          DATETIME(6) NULL,
    cancelled_At          DATETIME(6) NULL,
    cancellation_reason   VARCHAR(500) NULL,
    created_at            DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at            DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    deleted_at            DATETIME(6) NULL,
    version               BIGINT         NOT NULL DEFAULT 0,

    CONSTRAINT fk_events_organizer FOREIGN KEY (organizer_id) REFERENCES users (id),
    CONSTRAINT fk_created_by FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE CASCADE,

    CONSTRAINT chk_events_price CHECK (ticket_price >= 0.00),
    CONSTRAINT chk_events_date_order CHECK (end_at > start_at),
    CONSTRAINT chk_events_reg_window CHECK (registration_end_at > registration_start_at),
    CONSTRAINT chk_events_reg_before_start CHECK (registration_end_at <= start_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- Performance indexes aligned with query patterns
CREATE INDEX idx_events_status_start_at ON events (status, start_at);
CREATE INDEX idx_events_status_end_at ON events (status, end_at);
CREATE INDEX idx_events_organizer_status ON events (organizer_id, status);
CREATE INDEX idx_events_category ON events (category);
CREATE INDEX idx_events_deleted_at ON events (deleted_at);