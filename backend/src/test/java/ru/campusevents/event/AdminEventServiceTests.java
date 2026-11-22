package ru.campusevents.event;

import org.junit.jupiter.api.Test;
import ru.campusevents.user.AppUserRepository;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

class AdminEventServiceTests {
    @Test
    void applicationToEndedEventIsRejected() {
        Instant now = Instant.parse("2026-11-22T12:00:00Z");
        EventRepository events = mock(EventRepository.class);
        EventRegistrationRepository registrations = mock(EventRegistrationRepository.class);
        AppUserRepository users = mock(AppUserRepository.class);
        CampusEvent event = mock(CampusEvent.class);
        UUID eventId = UUID.randomUUID();

        when(events.findById(eventId)).thenReturn(Optional.of(event));
        when(event.getEndsAt()).thenReturn(now);

        AdminEventService service = new AdminEventService(
                events,
                mock(EventCategoryRepository.class),
                registrations,
                mock(EventTagRepository.class),
                mock(UserNotificationRepository.class),
                users,
                Clock.fixed(now, ZoneOffset.UTC));

        RegistrationConflictException exception = assertThrows(
                RegistrationConflictException.class,
                () -> service.apply(eventId, UUID.randomUUID()));

        assertEquals("Нельзя подать заявку на завершившееся событие", exception.getMessage());
        verifyNoInteractions(registrations, users);
    }
}
