package ru.campusevents.event;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/me")
public class MyEventsController {
    private final AdminEventService service;

    public MyEventsController(AdminEventService service) {
        this.service = service;
    }

    @GetMapping("/registrations")
    List<AdminEventService.MyRegistrationResponse> registrations(@AuthenticationPrincipal Jwt jwt) {
        return service.registrationsForUser(UUID.fromString(jwt.getSubject()));
    }
}
