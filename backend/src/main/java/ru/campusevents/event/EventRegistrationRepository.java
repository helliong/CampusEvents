package ru.campusevents.event;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface EventRegistrationRepository extends JpaRepository<EventRegistration, UUID> {
    @EntityGraph(attributePaths = {"user"})
    List<EventRegistration> findAllByEventIdOrderByRegisteredAtAsc(UUID eventId);
    @EntityGraph(attributePaths = {"event", "event.category", "event.program", "event.tags"})
    List<EventRegistration> findAllByUserIdOrderByEventStartsAtAsc(UUID userId);
    Optional<EventRegistration> findByEventIdAndUserId(UUID eventId, UUID userId);
    @EntityGraph(attributePaths = {"event", "user"})
    Optional<EventRegistration> findByQrToken(UUID qrToken);
    @EntityGraph(attributePaths = {"event", "user"})
    Optional<EventRegistration> findByCheckInCodeIgnoreCase(String checkInCode);
    long countByEventIdAndStatus(UUID eventId, RegistrationStatus status);
    List<EventRegistration> findAllByStatusAndEventStartsAtBetween(RegistrationStatus status, java.time.Instant from, java.time.Instant to);
}
