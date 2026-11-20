package ru.campusevents.event;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;

@Service
public class EventService {
    private final EventRepository events;
    private final EventRegistrationRepository registrations;
    private final EventReviewRepository reviews;

    public EventService(EventRepository events, EventRegistrationRepository registrations, EventReviewRepository reviews) {
        this.events = events;
        this.registrations = registrations;
        this.reviews = reviews;
    }

    @Transactional(readOnly = true)
    public List<EventResponse> findPublished() {
        return events.findAllByStatusOrderByStartsAtAsc(EventStatus.PUBLISHED).stream()
                .map(this::response)
                .toList();
    }

    @Transactional(readOnly = true)
    public EventResponse findPublishedBySlug(String slug) {
        return events.findBySlugAndStatus(slug, EventStatus.PUBLISHED)
                .map(this::response)
                .orElseThrow(EventNotFoundException::new);
    }

    private EventResponse response(CampusEvent event) {
        int confirmed = Math.toIntExact(registrations.countByEventIdAndStatus(event.getId(), RegistrationStatus.CONFIRMED));
        int attended = Math.toIntExact(registrations.countByEventIdAndStatus(event.getId(), RegistrationStatus.ATTENDED));
        int pending = Math.toIntExact(registrations.countByEventIdAndStatus(event.getId(), RegistrationStatus.PENDING));
        int waitlisted = Math.toIntExact(registrations.countByEventIdAndStatus(event.getId(), RegistrationStatus.WAITLISTED));
        List<EventReview> eventReviews = reviews.findAllByEventIdOrderByCreatedAtDesc(event.getId());
        double averageRating = eventReviews.stream().mapToInt(EventReview::getRating).average().orElse(0);
        return EventResponse.from(event, confirmed, attended, pending, waitlisted, averageRating, eventReviews.size());
    }

    public record CategoryResponse(UUID id, String slug, String name) {
        static CategoryResponse from(EventCategory category) {
            return new CategoryResponse(category.getId(), category.getSlug(), category.getName());
        }
    }

    public record TagResponse(UUID id, String slug, String name) {
        static TagResponse from(EventTag tag) {
            return new TagResponse(tag.getId(), tag.getSlug(), tag.getName());
        }
    }

    public record EventResponse(
            UUID id,
            String slug,
            String title,
            String summary,
            String description,
            Instant startsAt,
            Instant endsAt,
            String location,
            Integer capacity,
            int confirmedCount,
            int attendedCount,
            int pendingCount,
            int waitlistedCount,
            Integer availableCount,
            boolean registrationRequired,
            EventStatus status,
            CategoryResponse category,
            List<TagResponse> tags,
            List<String> program,
            double averageRating,
            int reviewCount
    ) {
        static EventResponse from(CampusEvent event) { return from(event, 0, 0, 0, 0, 0, 0); }

        static EventResponse from(CampusEvent event, int confirmedCount) {
            return from(event, confirmedCount, 0, 0, 0, 0, 0);
        }

        static EventResponse from(CampusEvent event, int confirmedCount, int pendingCount, int waitlistedCount) {
            return from(event, confirmedCount, 0, pendingCount, waitlistedCount, 0, 0);
        }

        static EventResponse from(CampusEvent event, int confirmedCount, int attendedCount, int pendingCount, int waitlistedCount,
                                  double averageRating, int reviewCount) {
            Integer availableCount = event.getCapacity() == null
                    ? null
                    : Math.max(0, event.getCapacity() - confirmedCount - attendedCount);
            List<TagResponse> tags = event.getTags().stream()
                    .sorted(Comparator.comparing(EventTag::getName))
                    .map(TagResponse::from)
                    .toList();
            return new EventResponse(
                    event.getId(), event.getSlug(), event.getTitle(), event.getSummary(), event.getDescription(),
                    event.getStartsAt(), event.getEndsAt(), event.getLocation(), event.getCapacity(),
                    confirmedCount, attendedCount, pendingCount, waitlistedCount, availableCount,
                    event.isRegistrationRequired(), event.getStatus(),
                    CategoryResponse.from(event.getCategory()), tags, List.copyOf(event.getProgram()),
                    averageRating, reviewCount
            );
        }
    }
}
