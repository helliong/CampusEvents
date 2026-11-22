package ru.campusevents.event;

import jakarta.validation.constraints.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import ru.campusevents.user.AppUser;
import ru.campusevents.user.AppUserRepository;

import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.LinkedHashSet;
import java.util.Locale;
import java.util.UUID;

@Service
public class AdminEventService {
    private final EventRepository events;
    private final EventCategoryRepository categories;
    private final EventRegistrationRepository registrations;
    private final EventTagRepository tags;
    private final UserNotificationRepository notifications;
    private final AppUserRepository users;
    private final Clock clock;

    public AdminEventService(EventRepository events, EventCategoryRepository categories,
                             EventRegistrationRepository registrations, EventTagRepository tags,
                             UserNotificationRepository notifications, AppUserRepository users, Clock clock) {
        this.events = events; this.categories = categories; this.registrations = registrations;
        this.tags = tags; this.notifications = notifications; this.users = users; this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<EventService.EventResponse> findAll() {
        return events.findAllByOrderByStartsAtDesc().stream().map(this::response).toList();
    }

    @Transactional(readOnly = true)
    public List<EventService.CategoryResponse> categories() {
        return categories.findAllByOrderByNameAsc().stream().map(EventService.CategoryResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public List<EventService.TagResponse> tags() {
        return tags.findAllByOrderByNameAsc().stream().map(EventService.TagResponse::from).toList();
    }

    @Transactional
    public EventService.EventResponse create(EventWriteRequest request, UUID organizerId) {
        validateDates(request);
        UUID id = UUID.randomUUID();
        String slug = normalizedSlug(request.slug(), id);
        ensureSlugAvailable(slug, id);
        EventCategory category = categories.findById(request.categoryId()).orElseThrow(EventNotFoundException::new);
        CampusEvent event = new CampusEvent(id, slug, request.title().trim(), request.summary().trim(),
                request.description().trim(), request.startsAt(), request.endsAt(), request.location().trim(),
                request.capacity(), request.registrationRequired(), EventStatus.DRAFT, category, organizerId,
                cleanProgram(request.program()));
        event.replaceTags(new LinkedHashSet<>(tags.findAllById(request.tagIds())));
        return response(events.save(event));
    }

    @Transactional
    public EventService.EventResponse update(UUID id, EventWriteRequest request) {
        validateDates(request);
        CampusEvent event = events.findWithDetailsById(id).orElseThrow(EventNotFoundException::new);
        String slug = normalizedSlug(request.slug(), id);
        ensureSlugAvailable(slug, id);
        EventCategory category = categories.findById(request.categoryId()).orElseThrow(EventNotFoundException::new);
        event.update(slug, request.title().trim(), request.summary().trim(), request.description().trim(),
                request.startsAt(), request.endsAt(), request.location().trim(), request.capacity(),
                request.registrationRequired(), category, cleanProgram(request.program()));
        event.replaceTags(new LinkedHashSet<>(tags.findAllById(request.tagIds())));
        notifyParticipants(event, "EVENT_UPDATED", "Программа события обновлена",
                "Проверьте актуальные дату, место и программу события «" + event.getTitle() + "».", "updated-" + Instant.now(clock).toEpochMilli());
        return response(event);
    }

    @Transactional
    public EventService.EventResponse changeStatus(UUID id, EventStatus status) {
        CampusEvent event = events.findWithDetailsById(id).orElseThrow(EventNotFoundException::new);
        event.changeStatus(status);
        if (status == EventStatus.CANCELLED) {
            notifyParticipants(event, "EVENT_CANCELLED", "Событие отменено",
                    "Событие «" + event.getTitle() + "» отменено организатором.", "cancelled");
        }
        return response(event);
    }

    @Transactional(readOnly = true)
    public List<RegistrationResponse> registrations(UUID eventId) {
        if (!events.existsById(eventId)) throw new EventNotFoundException();
        return registrations.findAllByEventIdOrderByRegisteredAtAsc(eventId).stream()
                .map(RegistrationResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public List<MyRegistrationResponse> registrationsForUser(UUID userId) {
        return registrations.findAllByUserIdOrderByEventStartsAtAsc(userId).stream()
                .map(registration -> new MyRegistrationResponse(
                        registration.getId(), registration.getStatus(), registration.getRegisteredAt(),
                        registration.getCheckInCode(), registration.getCheckedInAt(),
                        response(registration.getEvent())))
                .toList();
    }

    @Transactional
    public RegistrationResponse updateRegistration(UUID id, RegistrationStatus status) {
        EventRegistration registration = registrations.findById(id).orElseThrow(EventNotFoundException::new);
        if (isFinal(registration.getStatus())) {
            throw new RegistrationConflictException("Финальный статус заявки нельзя изменить");
        }
        if (status == RegistrationStatus.CONFIRMED && registration.getStatus() != RegistrationStatus.CONFIRMED) {
            Integer capacity = registration.getEvent().getCapacity();
            long occupied = registrations.countByEventIdAndStatus(registration.getEvent().getId(), RegistrationStatus.CONFIRMED)
                    + registrations.countByEventIdAndStatus(registration.getEvent().getId(), RegistrationStatus.ATTENDED);
            if (capacity != null && occupied >= capacity) status = RegistrationStatus.WAITLISTED;
        }
        registration.changeStatus(status, Instant.now(clock));
        if (status == RegistrationStatus.CONFIRMED) {
            createNotification(registration, "REGISTRATION_CONFIRMED", "Заявка подтверждена",
                    "Вы зарегистрированы на событие «" + registration.getEvent().getTitle() + "».", "confirmed");
        } else if (status == RegistrationStatus.REJECTED) {
            createNotification(registration, "REGISTRATION_REJECTED", "Заявка отклонена",
                    "Организатор отклонил заявку на событие «" + registration.getEvent().getTitle() + "».", "rejected");
        }
        return RegistrationResponse.from(registration);
    }

    @Transactional
    public RegistrationResponse apply(UUID eventId, UUID userId) {
        CampusEvent event = events.findById(eventId).orElseThrow(EventNotFoundException::new);
        Instant now = Instant.now(clock);
        if (!event.getEndsAt().isAfter(now)) {
            throw new RegistrationConflictException("Нельзя подать заявку на завершившееся событие");
        }
        if (registrations.findByEventIdAndUserId(eventId, userId).isPresent()) {
            throw new RegistrationConflictException("Вы уже подавали заявку на это событие");
        }
        AppUser user = users.findById(userId).orElseThrow(EventNotFoundException::new);
        EventRegistration registration = new EventRegistration(UUID.randomUUID(), event, user, now);
        Integer capacity = event.getCapacity();
        long occupied = registrations.countByEventIdAndStatus(eventId, RegistrationStatus.CONFIRMED)
                + registrations.countByEventIdAndStatus(eventId, RegistrationStatus.ATTENDED);
        if (capacity != null && occupied >= capacity) registration.putOnWaitlist(now);
        return RegistrationResponse.from(registrations.save(registration));
    }

    private boolean isFinal(RegistrationStatus status) {
        return status == RegistrationStatus.CONFIRMED
                || status == RegistrationStatus.REJECTED
                || status == RegistrationStatus.CANCELLED
                || status == RegistrationStatus.ATTENDED
                || status == RegistrationStatus.NO_SHOW;
    }

    private EventService.EventResponse response(CampusEvent event) {
        int confirmed = Math.toIntExact(registrations.countByEventIdAndStatus(event.getId(), RegistrationStatus.CONFIRMED));
        int attended = Math.toIntExact(registrations.countByEventIdAndStatus(event.getId(), RegistrationStatus.ATTENDED));
        int pending = Math.toIntExact(registrations.countByEventIdAndStatus(event.getId(), RegistrationStatus.PENDING));
        int waitlisted = Math.toIntExact(registrations.countByEventIdAndStatus(event.getId(), RegistrationStatus.WAITLISTED));
        return EventService.EventResponse.from(event, confirmed, attended, pending, waitlisted, 0, 0);
    }
    private void validateDates(EventWriteRequest request) {
        if (!request.endsAt().isAfter(request.startsAt())) throw new IllegalArgumentException("Дата окончания должна быть позже начала");
    }
    private String normalizedSlug(String slug, UUID id) {
        String value = slug == null ? "" : slug.trim().toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9а-яё]+", "-").replaceAll("(^-|-$)", "");
        return value.isBlank() ? "event-" + id.toString().substring(0, 8) : value;
    }
    private void ensureSlugAvailable(String slug, UUID id) {
        if (events.existsBySlugIgnoreCaseAndIdNot(slug, id)) throw new IllegalArgumentException("Такой URL уже используется");
    }
    private List<String> cleanProgram(List<String> program) {
        return program == null ? List.of() : program.stream().map(String::trim).filter(s -> !s.isBlank()).toList();
    }

    private void notifyParticipants(CampusEvent event, String type, String title, String message, String key) {
        registrations.findAllByEventIdOrderByRegisteredAtAsc(event.getId()).stream()
                .filter(item -> item.getStatus() == RegistrationStatus.CONFIRMED || item.getStatus() == RegistrationStatus.WAITLISTED)
                .forEach(item -> createNotification(item, type, title, message, key));
    }

    private void createNotification(EventRegistration registration, String type, String title, String message, String key) {
        String deduplicationKey = registration.getEvent().getId() + "-" + key;
        if (!notifications.existsByUserIdAndDeduplicationKey(registration.getUser().getId(), deduplicationKey)) {
            notifications.save(new UserNotification(UUID.randomUUID(), registration.getUser(), registration.getEvent(),
                    type, title, message, deduplicationKey, Instant.now(clock)));
        }
    }

    public record EventWriteRequest(
            String slug,
            @NotBlank @Size(max = 240) String title,
            @NotBlank @Size(max = 600) String summary,
            @NotBlank String description,
            @NotNull Instant startsAt,
            @NotNull Instant endsAt,
            @NotBlank @Size(max = 240) String location,
            @Positive Integer capacity,
            boolean registrationRequired,
            @NotNull UUID categoryId,
            List<UUID> tagIds,
            List<@Size(max = 500) String> program
    ) { public EventWriteRequest { tagIds = tagIds == null ? List.of() : List.copyOf(tagIds); } }

    public record RegistrationResponse(UUID id, UUID eventId, UUID userId, String displayName,
                                       String email, RegistrationStatus status, Instant registeredAt,
                                       String qrToken, Instant checkedInAt) {
        static RegistrationResponse from(EventRegistration value) {
            return new RegistrationResponse(value.getId(), value.getEvent().getId(), value.getUser().getId(),
                    value.getUser().getDisplayName(), value.getUser().getEmail(), value.getStatus(), value.getRegisteredAt(),
                    value.getCheckInCode(), value.getCheckedInAt());
        }
    }

    public record MyRegistrationResponse(UUID id, RegistrationStatus status, Instant registeredAt,
                                         String qrToken, Instant checkedInAt,
                                         EventService.EventResponse event) {}
}
