package ru.campusevents.event;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/events")
public class EventRegistrationController {
    private final AdminEventService service;
    public EventRegistrationController(AdminEventService service) { this.service = service; }

    @PostMapping("/{id}/registrations")
    @ResponseStatus(HttpStatus.CREATED)
    AdminEventService.RegistrationResponse apply(@PathVariable UUID id, @AuthenticationPrincipal Jwt jwt) {
        return service.apply(id, UUID.fromString(jwt.getSubject()));
    }
}
