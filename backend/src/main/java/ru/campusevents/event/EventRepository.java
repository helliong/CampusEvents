package ru.campusevents.event;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface EventRepository extends JpaRepository<CampusEvent, UUID> {
    @EntityGraph(attributePaths = {"category", "program", "tags"})
    List<CampusEvent> findAllByStatusOrderByStartsAtAsc(EventStatus status);

    @EntityGraph(attributePaths = {"category", "program", "tags"})
    Optional<CampusEvent> findBySlugAndStatus(String slug, EventStatus status);

    @EntityGraph(attributePaths = {"category", "program", "tags"})
    List<CampusEvent> findAllByOrderByStartsAtDesc();

    @EntityGraph(attributePaths = {"category", "program", "tags"})
    Optional<CampusEvent> findWithDetailsById(UUID id);

    boolean existsBySlugIgnoreCaseAndIdNot(String slug, UUID id);
}
