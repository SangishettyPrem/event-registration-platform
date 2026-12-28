DELETE FROM flyway_schema_history WHERE version = '17' AND success = 0;

CREATE UNIQUE INDEX uq_payments_provider_order_id
    ON payments (provider_order_id);

CREATE UNIQUE INDEX uq_payments_provider_payment_id
    ON payments (provider_payment_id);