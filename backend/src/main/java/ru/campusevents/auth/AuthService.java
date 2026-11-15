package ru.campusevents.auth;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import ru.campusevents.user.AppUser;
import ru.campusevents.user.AppUserRepository;

import java.time.Clock;
import java.util.Locale;
import java.util.UUID;

@Service
public class AuthService {
    private static final String DUMMY_HASH = "$2a$12$aqIfIlyXlhuJdxkp33c9KeZ4xSQ9DPruVg49bQmHsJH4Hq3.kVK6C";

    private final AppUserRepository users;
    private final PasswordEncoder passwordEncoder;
    private final BruteForceProtectionService bruteForceProtection;
    private final TokenService tokenService;
    private final Clock clock;

    public AuthService(AppUserRepository users, PasswordEncoder passwordEncoder,
                       BruteForceProtectionService bruteForceProtection,
                       TokenService tokenService, Clock clock) {
        this.users = users;
        this.passwordEncoder = passwordEncoder;
        this.bruteForceProtection = bruteForceProtection;
        this.tokenService = tokenService;
        this.clock = clock;
    }

    @Transactional
    public TokenService.TokenPair register(String firstName, String lastName, String email, String password,
                                           String ipAddress, String userAgent) {
        String normalizedEmail = normalizeEmail(email);
        if (users.existsByEmailIgnoreCase(normalizedEmail)) throw new EmailAlreadyExistsException();

        AppUser user = new AppUser(
                UUID.randomUUID(), normalizedEmail, firstName.strip() + " " + lastName.strip(),
                passwordEncoder.encode(password), "USER", clock.instant()
        );
        try {
            users.saveAndFlush(user);
        } catch (DataIntegrityViolationException exception) {
            throw new EmailAlreadyExistsException();
        }
        return tokenService.issue(user, ipAddress, userAgent);
    }

    public TokenService.TokenPair login(String email, String password, String ipAddress, String userAgent) {
        String normalizedEmail = normalizeEmail(email);
        bruteForceProtection.checkAllowed(normalizedEmail, ipAddress);
        AppUser user = users.findByEmailIgnoreCase(normalizedEmail).orElse(null);
        String hash = user == null ? DUMMY_HASH : user.getPasswordHash();

        if (!passwordEncoder.matches(password, hash) || user == null) {
            bruteForceProtection.recordFailure(normalizedEmail, ipAddress);
            throw new AuthenticationFailedException();
        }

        bruteForceProtection.recordSuccess(normalizedEmail, ipAddress);
        return tokenService.issue(user, ipAddress, userAgent);
    }

    @Transactional
    public TokenService.TokenPair changeEmail(UUID userId, String currentPassword, String newEmail,
                                              String ipAddress, String userAgent) {
        AppUser user = authenticatedUser(userId, currentPassword);
        String normalizedEmail = normalizeEmail(newEmail);
        if (!user.getEmail().equals(normalizedEmail) && users.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new EmailAlreadyExistsException();
        }
        user.changeEmail(normalizedEmail);
        try {
            users.saveAndFlush(user);
        } catch (DataIntegrityViolationException exception) {
            throw new EmailAlreadyExistsException();
        }
        return tokenService.replaceAllSessions(user, ipAddress, userAgent);
    }

    @Transactional
    public TokenService.TokenPair changePassword(UUID userId, String currentPassword, String newPassword,
                                                 String ipAddress, String userAgent) {
        AppUser user = authenticatedUser(userId, currentPassword);
        user.changePasswordHash(passwordEncoder.encode(newPassword));
        users.saveAndFlush(user);
        return tokenService.replaceAllSessions(user, ipAddress, userAgent);
    }

    private AppUser authenticatedUser(UUID userId, String currentPassword) {
        AppUser user = users.findById(userId).orElseThrow(AuthenticationFailedException::new);
        if (!passwordEncoder.matches(currentPassword, user.getPasswordHash())) {
            throw new CurrentPasswordInvalidException();
        }
        return user;
    }

    private String normalizeEmail(String email) {
        return email.strip().toLowerCase(Locale.ROOT);
    }
}
