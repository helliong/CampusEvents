package ru.campusevents.event;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ResponseStatus;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/me")
public class MyEventsController {
    private final AdminEventService service;
    private final EventEngagementService engagement;

    public MyEventsController(AdminEventService service, EventEngagementService engagement) {
        this.service = service;
        this.engagement = engagement;
    }

    @GetMapping("/registrations")
    List<AdminEventService.MyRegistrationResponse> registrations(@AuthenticationPrincipal Jwt jwt) {
        return service.registrationsForUser(UUID.fromString(jwt.getSubject()));
    }

    @GetMapping("/notifications")
    List<EventEngagementService.NotificationResponse> notifications(@AuthenticationPrincipal Jwt jwt) {
        return engagement.notifications(UUID.fromString(jwt.getSubject()));
    }

    @PostMapping("/notifications/{id}/read")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void readNotification(@PathVariable UUID id, @AuthenticationPrincipal Jwt jwt) {
        engagement.markRead(id, UUID.fromString(jwt.getSubject()));
    }
}
