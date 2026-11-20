package ru.campusevents.user;

import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import ru.campusevents.config.AdminProperties;

import java.time.Clock;
import java.time.Instant;
import java.util.Locale;
import java.util.UUID;

@Component
public class AdminAccountInitializer implements ApplicationRunner {
    private final AppUserRepository users;
    private final PasswordEncoder passwordEncoder;
    private final AdminProperties properties;
    private final Clock clock;

    public AdminAccountInitializer(AppUserRepository users, PasswordEncoder passwordEncoder,
                                   AdminProperties properties, Clock clock) {
        this.users = users;
        this.passwordEncoder = passwordEncoder;
        this.properties = properties;
        this.clock = clock;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (properties.email() == null || properties.email().isBlank()
                || properties.password() == null || properties.password().isBlank()) return;

        String email = properties.email().trim().toLowerCase(Locale.ROOT);
        String passwordHash = passwordEncoder.encode(properties.password());
        AppUser admin = users.findByEmailIgnoreCase(email)
                .orElseGet(() -> new AppUser(UUID.randomUUID(), email, "Администратор",
                        passwordHash, "ADMIN", Instant.now(clock)));
        admin.configureAsAdmin(passwordHash);
        users.save(admin);
    }
}
