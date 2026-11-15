package ru.campusevents.auth;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;

import java.util.Optional;
import java.util.UUID;

public interface LoginAttemptRepository extends JpaRepository<LoginAttempt, UUID> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<LoginAttempt> findByLoginKeyAndIpAddress(String loginKey, String ipAddress);
    void deleteByLoginKeyAndIpAddress(String loginKey, String ipAddress);
}
