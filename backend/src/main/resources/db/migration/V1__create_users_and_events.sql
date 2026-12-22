CREATE TABLE users
(
    id            BIGINT       NOT NULL AUTO_INCREMENT,
    name          VARCHAR(200) NOT NULL,
    email         VARCHAR(200) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role          ENUM('ADMIN', 'ORGANIZER', 'ATTENDEE')
        NOT NULL DEFAULT 'ATTENDEE',
    is_verified   BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    deleted_at    DATETIME(6),

    CONSTRAINT pk_users PRIMARY KEY (id),
    CONSTRAINT uk_users_email UNIQUE (email)
);

CREATE TABLE events
(
    id           BIGINT         NOT NULL AUTO_INCREMENT,
    organizer_id BIGINT         NOT NULL,
    title        VARCHAR(200)   NOT NULL,
    description  TEXT,
    venue        VARCHAR(200)   NOT NULL,
    event_date   DATETIME(6) NOT NULL,
    max_capacity INT            NOT NULL,
    ticket_price DECIMAL(10, 2) NOT NULL,
    status       ENUM('DRAFT', 'PUBLISHED', 'ONGOING', 'COMPLETED', 'CANCELLED')
        NOT NULL DEFAULT 'DRAFT',
    is_deleted   BOOLEAN        NOT NULL DEFAULT FALSE,
    created_at   TIMESTAMP      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at   TIMESTAMP      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    deleted_at   DATETIME(6),

    CONSTRAINT pk_events PRIMARY KEY (id),
    CONSTRAINT fk_events_organizer
        FOREIGN KEY (organizer_id) REFERENCES users (id),

    CONSTRAINT chk_events_capacity CHECK (max_capacity > 0),
    CONSTRAINT chk_events_price CHECK (ticket_price >= 0),

    INDEX        idx_events_organizer (organizer_id),
    INDEX        idx_events_status_date (status, event_date)
);
