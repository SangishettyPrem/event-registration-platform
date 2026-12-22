DROP TABLE IF EXISTS organizer_applications;

CREATE TABLE organizer_applications
(
    id                BIGINT PRIMARY KEY AUTO_INCREMENT,
    organizer_id      BIGINT       NOT NULL,
    organization_name VARCHAR(255) NOT NULL,
    description       TEXT         NOT NULL,
    mobile_number     VARCHAR(10)  NOT NULL,
    website_url       VARCHAR(255),
    reviewed_by       BIGINT       NOT NULL,
    rejection_reason  TEXT,
    status            ENUM('PENDING', 'APPROVED', 'REJECTED') NOT NULL DEFAULT 'PENDING',
    reviewed_at       TIMESTAMP,
    created_at        TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at        TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_organizer_application_organizer FOREIGN KEY (organizer_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_organizer_application_reviewed_by FOREIGN KEY (reviewed_by) REFERENCES users (id) ON DELETE CASCADE
);