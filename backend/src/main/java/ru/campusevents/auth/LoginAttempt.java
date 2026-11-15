package ru.campusevents.auth;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "login_attempt", uniqueConstraints = @UniqueConstraint(columnNames = {"login_key", "ip_address"}))
public class LoginAttempt {
    @Id
    private UUID id;

    @Column(name = "login_key", nullable = false, length = 64)
    private String loginKey;

    @Column(name = "ip_address", nullable = false, length = 64)
    private String ipAddress;

    @Column(name = "failed_count", nullable = false)
    private int failedCount;

    @Column(name = "last_failed_at", nullable = false)
    private Instant lastFailedAt;

    @Column(name = "blocked_until")
    private Instant blockedUntil;

    protected LoginAttempt() {
    }

    public LoginAttempt(String loginKey, String ipAddress, Instant now) {
        this.id = UUID.randomUUID();
        this.loginKey = loginKey;
        this.ipAddress = ipAddress;
        this.lastFailedAt = now;
    }

    public int getFailedCount() { return failedCount; }
    public Instant getBlockedUntil() { return blockedUntil; }

    public void recordFailure(Instant now, int maxAttempts, Instant blockUntil) {
        if (lastFailedAt.isBefore(now.minusSeconds(3600))) failedCount = 0;
        failedCount++;
        lastFailedAt = now;
        if (failedCount >= maxAttempts) blockedUntil = blockUntil;
    }
}
