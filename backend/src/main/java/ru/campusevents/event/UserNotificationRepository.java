package ru.campusevents.event;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface UserNotificationRepository extends JpaRepository<UserNotification, UUID> {
    @EntityGraph(attributePaths = "event")
    List<UserNotification> findAllByUserIdOrderByCreatedAtDesc(UUID userId);
    boolean existsByUserIdAndDeduplicationKey(UUID userId, String deduplicationKey);
}
