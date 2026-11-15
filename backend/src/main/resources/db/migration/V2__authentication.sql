ALTER TABLE app_user
    ADD COLUMN password_hash VARCHAR(100) NOT NULL,
    ADD COLUMN role VARCHAR(32) NOT NULL DEFAULT 'USER';

CREATE TABLE refresh_session (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES app_user(id) ON DELETE CASCADE,
    token_hash CHAR(64) NOT NULL UNIQUE,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    last_used_at TIMESTAMPTZ,
    revoked_at TIMESTAMPTZ,
    ip_address VARCHAR(64),
    user_agent VARCHAR(512)
);

CREATE INDEX idx_refresh_session_user_id ON refresh_session(user_id);
CREATE INDEX idx_refresh_session_expires_at ON refresh_session(expires_at);

CREATE TABLE revoked_access_token (
    jwt_id UUID PRIMARY KEY,
    expires_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX idx_revoked_access_token_expires_at ON revoked_access_token(expires_at);

CREATE TABLE login_attempt (
    id UUID PRIMARY KEY,
    login_key CHAR(64) NOT NULL,
    ip_address VARCHAR(64) NOT NULL,
    failed_count INTEGER NOT NULL DEFAULT 0,
    last_failed_at TIMESTAMPTZ NOT NULL,
    blocked_until TIMESTAMPTZ,
    CONSTRAINT uq_login_attempt UNIQUE (login_key, ip_address)
);

CREATE INDEX idx_login_attempt_blocked_until ON login_attempt(blocked_until);
