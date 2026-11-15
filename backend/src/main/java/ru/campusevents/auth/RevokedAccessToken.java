package ru.campusevents.auth;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "revoked_access_token")
public class RevokedAccessToken {
    @Id
    @Column(name = "jwt_id")
    private UUID jwtId;

    @Column(name = "expires_at", nullable = false)
    private Instant expiresAt;

    protected RevokedAccessToken() {
    }

    public RevokedAccessToken(UUID jwtId, Instant expiresAt) {
        this.jwtId = jwtId;
        this.expiresAt = expiresAt;
    }
}
