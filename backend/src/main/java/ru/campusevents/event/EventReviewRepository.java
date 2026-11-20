package ru.campusevents.event;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface EventReviewRepository extends JpaRepository<EventReview, UUID> {
    @EntityGraph(attributePaths = "user")
    List<EventReview> findAllByEventIdOrderByCreatedAtDesc(UUID eventId);
    Optional<EventReview> findByEventIdAndUserId(UUID eventId, UUID userId);
    long countByEventId(UUID eventId);
}
