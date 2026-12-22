DROP TABLE IF EXISTS refresh_tokens;

CREATE TABLE refresh_tokens
(
    id                BIGINT   NOT NULL AUTO_INCREMENT,
    user_id           BIGINT   NOT NULL,
    token_hash        CHAR(64) NOT NULL,
    family_id         CHAR(36) NOT NULL,
    expires_at        DATETIME(6) NOT NULL,
    family_expires_at DATETIME(6) NOT NULL,
    used_at           DATETIME(6) NULL,
    revoked_at        DATETIME(6) NULL,
    created_at        DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),

    CONSTRAINT pk_refresh_tokens PRIMARY KEY (id),

    CONSTRAINT uk_refresh_token_hash
        UNIQUE (token_hash),

    CONSTRAINT fk_refresh_token_user
        FOREIGN KEY (user_id)
            REFERENCES users (id),

    INDEX             idx_refresh_token_family (family_id),
    INDEX             idx_refresh_token_user (user_id)
);
