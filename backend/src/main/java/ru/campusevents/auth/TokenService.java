package ru.campusevents.auth;

import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import ru.campusevents.config.SecurityProperties;
import ru.campusevents.user.AppUser;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.UUID;

@Service
public class TokenService {
    private final JwtEncoder jwtEncoder;
    private final RefreshSessionRepository refreshSessions;
    private final RevokedAccessTokenRepository revokedAccessTokens;
    private final SecurityProperties properties;
    private final Clock clock;
    private final SecureRandom secureRandom = new SecureRandom();

    public TokenService(JwtEncoder jwtEncoder, RefreshSessionRepository refreshSessions,
                        RevokedAccessTokenRepository revokedAccessTokens,
                        SecurityProperties properties, Clock clock) {
        this.jwtEncoder = jwtEncoder;
        this.refreshSessions = refreshSessions;
        this.revokedAccessTokens = revokedAccessTokens;
        this.properties = properties;
        this.clock = clock;
    }

    @Transactional
    public TokenPair issue(AppUser user, String ipAddress, String userAgent) {
        Instant now = clock.instant();
        Instant accessExpiresAt = now.plus(properties.accessTokenTtl());
        String jwtId = UUID.randomUUID().toString();
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer(properties.issuer())
                .issuedAt(now)
                .expiresAt(accessExpiresAt)
                .subject(user.getId().toString())
                .id(jwtId)
                .claim("email", user.getEmail())
                .claim("name", user.getDisplayName())
                .claim("role", user.getRole())
                .build();
        JwsHeader header = JwsHeader.with(MacAlgorithm.HS256).build();
        String accessToken = jwtEncoder.encode(JwtEncoderParameters.from(header, claims)).getTokenValue();

        byte[] refreshBytes = new byte[32];
        secureRandom.nextBytes(refreshBytes);
        String refreshToken = Base64.getUrlEncoder().withoutPadding().encodeToString(refreshBytes);
        Instant refreshExpiresAt = now.plus(properties.refreshTokenTtl());
        refreshSessions.save(new RefreshSession(
                UUID.randomUUID(), user, hash(refreshToken), refreshExpiresAt, now,
                limit(ipAddress, 64), limit(userAgent, 512)
        ));
        return new TokenPair(accessToken, accessExpiresAt, refreshToken, refreshExpiresAt, user);
    }

    @Transactional
    public TokenPair rotate(String refreshToken, String ipAddress, String userAgent) {
        Instant now = clock.instant();
        RefreshSession session = refreshSessions.findByTokenHash(hash(refreshToken))
                .orElseThrow(AuthenticationFailedException::new);

        if (session.getRevokedAt() != null) {
            refreshSessions.revokeAllForUser(session.getUser().getId(), now);
            throw new AuthenticationFailedException();
        }
        if (!session.getExpiresAt().isAfter(now)) {
            session.revoke(now);
            throw new AuthenticationFailedException();
        }

        session.revoke(now);
        return issue(session.getUser(), ipAddress, userAgent);
    }

    @Transactional
    public void revokeRefresh(String refreshToken) {
        if (refreshToken == null || refreshToken.isBlank()) return;
        refreshSessions.findByTokenHash(hash(refreshToken))
                .filter(session -> session.getRevokedAt() == null)
                .ifPresent(session -> session.revoke(clock.instant()));
    }

    public void revokeAccess(String jwtId, Instant expiresAt) {
        if (jwtId == null || expiresAt == null || !expiresAt.isAfter(clock.instant())) return;
        try {
            revokedAccessTokens.save(new RevokedAccessToken(UUID.fromString(jwtId), expiresAt));
        } catch (IllegalArgumentException ignored) {
            // Tokens issued by this service always contain a UUID jti.
        }
    }

    @Transactional
    public TokenPair replaceAllSessions(AppUser user, String ipAddress, String userAgent) {
        refreshSessions.revokeAllForUser(user.getId(), clock.instant());
        return issue(user, ipAddress, userAgent);
    }

    private String hash(String value) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256")
                    .digest(value.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException(exception);
        }
    }

    private String limit(String value, int maxLength) {
        if (value == null) return null;
        return value.length() <= maxLength ? value : value.substring(0, maxLength);
    }

    public record TokenPair(String accessToken, Instant accessExpiresAt, String refreshToken,
                            Instant refreshExpiresAt, AppUser user) {
    }
}
