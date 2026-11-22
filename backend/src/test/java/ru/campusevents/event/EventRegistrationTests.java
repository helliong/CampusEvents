package ru.campusevents.event;

import org.junit.jupiter.api.Test;
import ru.campusevents.user.AppUser;

import java.time.Instant;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;

class EventRegistrationTests {
    @Test
    void confirmationCreatesShortCheckInCode() {
        EventRegistration registration = new EventRegistration(
                UUID.randomUUID(), mock(CampusEvent.class), mock(AppUser.class), Instant.now());

        registration.changeStatus(RegistrationStatus.CONFIRMED, Instant.now());

        assertNotNull(registration.getQrToken());
        assertTrue(registration.getCheckInCode().matches("[2-9A-HJ-NP-Z]{4}-[2-9A-HJ-NP-Z]{4}-[2-9A-HJ-NP-Z]{2}"));
    }
}
