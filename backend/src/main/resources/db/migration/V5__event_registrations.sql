CREATE TABLE event_registration (
    id UUID PRIMARY KEY,
    event_id UUID NOT NULL REFERENCES event(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES app_user(id) ON DELETE CASCADE,
    status VARCHAR(32) NOT NULL DEFAULT 'PENDING',
    registered_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_event_registration UNIQUE (event_id, user_id),
    CONSTRAINT chk_registration_status CHECK (status IN (
        'PENDING', 'CONFIRMED', 'WAITLISTED', 'REJECTED', 'CANCELLED', 'ATTENDED', 'NO_SHOW'
    ))
);

CREATE INDEX idx_registration_event_status ON event_registration(event_id, status);
CREATE INDEX idx_registration_user ON event_registration(user_id);
