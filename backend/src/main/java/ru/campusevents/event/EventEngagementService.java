package ru.campusevents.event;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import ru.campusevents.user.AppUser;
import ru.campusevents.user.AppUserRepository;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Service
public class EventEngagementService {
    private final EventRepository events;
    private final EventRegistrationRepository registrations;
    private final EventReviewRepository reviews;
    private final UserNotificationRepository notifications;
    private final AppUserRepository users;
    private final Clock clock;

    public EventEngagementService(EventRepository events, EventRegistrationRepository registrations,
                                  EventReviewRepository reviews, UserNotificationRepository notifications,
                                  AppUserRepository users, Clock clock) {
        this.events = events; this.registrations = registrations; this.reviews = reviews;
        this.notifications = notifications; this.users = users; this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<ReviewResponse> reviews(UUID eventId) {
        if (!events.existsById(eventId)) throw new EventNotFoundException();
        return reviews.findAllByEventIdOrderByCreatedAtDesc(eventId).stream().map(ReviewResponse::from).toList();
    }

    @Transactional
    public ReviewResponse review(UUID eventId, UUID userId, ReviewRequest request) {
        EventRegistration registration = registrations.findByEventIdAndUserId(eventId, userId)
                .orElseThrow(() -> new RegistrationConflictException("Отзыв доступен только участникам события"));
        if (registration.getStatus() != RegistrationStatus.ATTENDED) {
            throw new RegistrationConflictException("Оставить отзыв можно после отметки о посещении");
        }
        Instant now = Instant.now(clock);
        if (registration.getEvent().getEndsAt().isAfter(now)) {
            throw new RegistrationConflictException("Оставить отзыв можно после окончания события");
        }
        EventReview review = reviews.findByEventIdAndUserId(eventId, userId)
                .map(value -> { value.update(request.rating(), request.comment().trim(), now); return value; })
                .orElseGet(() -> new EventReview(UUID.randomUUID(), registration.getEvent(), registration.getUser(),
                        request.rating(), request.comment().trim(), now));
        return ReviewResponse.from(reviews.save(review));
    }

    @Transactional
    public AdminEventService.RegistrationResponse checkIn(String token) {
        String normalizedToken = token.trim();
        EventRegistration registration = registrations.findByCheckInCodeIgnoreCase(normalizedToken).orElseGet(() -> {
            try {
                return registrations.findByQrToken(UUID.fromString(normalizedToken))
                        .orElseThrow(() -> new RegistrationConflictException("QR-код не найден"));
            } catch (IllegalArgumentException exception) {
                throw new RegistrationConflictException("QR-код не найден");
            }
        });
        if (registration.getStatus() == RegistrationStatus.ATTENDED) {
            throw new RegistrationConflictException("Вход уже был подтверждён");
        }
        if (registration.getStatus() != RegistrationStatus.CONFIRMED) {
            throw new RegistrationConflictException("Регистрация не подтверждена");
        }
        registration.checkIn(Instant.now(clock));
        return AdminEventService.RegistrationResponse.from(registration);
    }

    @Transactional
    public List<NotificationResponse> notifications(UUID userId) {
        createUpcomingReminders(userId);
        return notifications.findAllByUserIdOrderByCreatedAtDesc(userId).stream().map(NotificationResponse::from).toList();
    }

    @Transactional
    public void markRead(UUID notificationId, UUID userId) {
        UserNotification notification = notifications.findById(notificationId).orElseThrow(EventNotFoundException::new);
        if (!notification.getUser().getId().equals(userId)) throw new EventNotFoundException();
        notification.markRead(Instant.now(clock));
    }

    private void createUpcomingReminders(UUID userId) {
        Instant now = Instant.now(clock);
        Instant until = now.plus(Duration.ofHours(48));
        AppUser user = users.findById(userId).orElseThrow(EventNotFoundException::new);
        registrations.findAllByStatusAndEventStartsAtBetween(RegistrationStatus.CONFIRMED, now, until).stream()
                .filter(registration -> registration.getUser().getId().equals(userId))
                .forEach(registration -> {
                    String key = registration.getEvent().getId() + "-reminder-48h";
                    if (!notifications.existsByUserIdAndDeduplicationKey(userId, key)) {
                        notifications.save(new UserNotification(UUID.randomUUID(), user, registration.getEvent(),
                                "EVENT_REMINDER", "Событие скоро начнётся",
                                "«" + registration.getEvent().getTitle() + "» начнётся в течение 48 часов.", key, now));
                    }
                });
    }

    public record ReviewRequest(@Min(1) @Max(5) int rating, @Size(max = 1200) String comment) {
        public ReviewRequest { comment = comment == null ? "" : comment; }
    }
    public record ReviewResponse(UUID id, UUID eventId, String displayName, int rating, String comment, Instant createdAt) {
        static ReviewResponse from(EventReview value) {
            return new ReviewResponse(value.getId(), value.getEvent().getId(), value.getUser().getDisplayName(),
                    value.getRating(), value.getComment(), value.getCreatedAt());
        }
    }
    public record NotificationResponse(UUID id, UUID eventId, String eventSlug, String type, String title,
                                       String message, Instant readAt, Instant createdAt) {
        static NotificationResponse from(UserNotification value) {
            return new NotificationResponse(value.getId(), value.getEvent() == null ? null : value.getEvent().getId(),
                    value.getEvent() == null ? null : value.getEvent().getSlug(), value.getType(), value.getTitle(),
                    value.getMessage(), value.getReadAt(), value.getCreatedAt());
        }
    }
}
