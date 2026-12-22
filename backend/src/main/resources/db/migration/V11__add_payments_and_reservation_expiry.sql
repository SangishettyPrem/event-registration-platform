-- Add expires_at column to registrations table
ALTER TABLE registrations
    ADD COLUMN expires_at TIMESTAMP DEFAULT NULL;

-- Fast lookup for the expiry scheduler
CREATE INDEX idx_registrations_status_expires ON registrations (status, expires_at);

CREATE TABLE payments
(
    id                  BIGINT PRIMARY KEY AUTO_INCREMENT,
    registration_id     BIGINT         NOT NULL,
    user_id             BIGINT         NOT NULL,
    amount              DECIMAL(10, 2) NOT NULL,
    currency            VARCHAR(10)    NOT NULL DEFAULT 'INR',
    provider            VARCHAR(30)    NOT NULL, -- RAZORPAY, STRIPE, MOCK
    provider_order_id   VARCHAR(100) UNIQUE,     -- Order/Intent ID from gateway
    provider_payment_id VARCHAR(100) UNIQUE,     -- Final payment ID after success
    status              VARCHAR(30)    NOT NULL, -- INITIATED, SUCCEEDED, FAILED, REFUNDED
    created_at          TIMESTAMP      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at          TIMESTAMP      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    version             BIGINT         NOT NULL DEFAULT 0,

    CONSTRAINT fk_payments_registration FOREIGN KEY (registration_id) REFERENCES registrations (id),
    CONSTRAINT fk_payments_user FOREIGN KEY (user_id) REFERENCES users (id)
);

CREATE INDEX idx_payments_registration ON payments (registration_id);
CREATE INDEX idx_payments_user ON payments (user_id);
