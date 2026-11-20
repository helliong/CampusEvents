ALTER TABLE event_registration
    ADD COLUMN qr_token UUID UNIQUE,
    ADD COLUMN checked_in_at TIMESTAMPTZ;

CREATE TABLE event_review (
    id UUID PRIMARY KEY,
    event_id UUID NOT NULL REFERENCES event(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES app_user(id) ON DELETE CASCADE,
    rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment VARCHAR(1200) NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_event_review_user UNIQUE (event_id, user_id)
);

CREATE INDEX idx_event_review_event ON event_review(event_id);

CREATE TABLE user_notification (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES app_user(id) ON DELETE CASCADE,
    event_id UUID REFERENCES event(id) ON DELETE CASCADE,
    type VARCHAR(32) NOT NULL,
    title VARCHAR(240) NOT NULL,
    message VARCHAR(800) NOT NULL,
    deduplication_key VARCHAR(240) NOT NULL,
    read_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_notification_user_key UNIQUE (user_id, deduplication_key)
);

CREATE INDEX idx_notification_user_created ON user_notification(user_id, created_at DESC);
