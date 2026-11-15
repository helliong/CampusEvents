package ru.campusevents.auth;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import ru.campusevents.config.SecurityProperties;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Clock;
import java.time.Instant;
import java.util.HexFormat;

@Service
public class BruteForceProtectionService {
    private final LoginAttemptRepository repository;
    private final SecurityProperties properties;
    private final Clock clock;

    public BruteForceProtectionService(LoginAttemptRepository repository, SecurityProperties properties, Clock clock) {
        this.repository = repository;
        this.properties = properties;
        this.clock = clock;
    }

    @Transactional
    public void checkAllowed(String email, String ipAddress) {
        Instant now = clock.instant();
        repository.findByLoginKeyAndIpAddress(key(email), ipAddress)
                .filter(attempt -> attempt.getBlockedUntil() != null && attempt.getBlockedUntil().isAfter(now))
                .ifPresent(attempt -> { throw new TooManyLoginAttemptsException(attempt.getBlockedUntil()); });
    }

    @Transactional
    public void recordFailure(String email, String ipAddress) {
        Instant now = clock.instant();
        String key = key(email);
        LoginAttempt attempt = repository.findByLoginKeyAndIpAddress(key, ipAddress)
                .orElseGet(() -> new LoginAttempt(key, ipAddress, now));
        attempt.recordFailure(now, properties.maxLoginAttempts(), now.plus(properties.loginBlockDuration()));
        repository.save(attempt);
    }

    @Transactional
    public void recordSuccess(String email, String ipAddress) {
        repository.deleteByLoginKeyAndIpAddress(key(email), ipAddress);
    }

    private String key(String email) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256")
                    .digest(email.strip().toLowerCase().getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException(exception);
        }
    }
}
