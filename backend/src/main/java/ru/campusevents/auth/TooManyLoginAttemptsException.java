package ru.campusevents.auth;

import java.time.Instant;

public class TooManyLoginAttemptsException extends RuntimeException {
    private final Instant retryAt;

    public TooManyLoginAttemptsException(Instant retryAt) {
        super("Too many login attempts");
        this.retryAt = retryAt;
    }

    public Instant getRetryAt() { return retryAt; }
}
