package ru.campusevents.event;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/events")
public class EventRegistrationController {
    private final AdminEventService service;
    private final EventEngagementService engagement;
    public EventRegistrationController(AdminEventService service, EventEngagementService engagement) {
        this.service = service; this.engagement = engagement;
    }

    @PostMapping("/{id}/registrations")
    @ResponseStatus(HttpStatus.CREATED)
    AdminEventService.RegistrationResponse apply(@PathVariable UUID id, @AuthenticationPrincipal Jwt jwt) {
        return service.apply(id, UUID.fromString(jwt.getSubject()));
    }

    @PostMapping("/{id}/reviews")
    EventEngagementService.ReviewResponse review(@PathVariable UUID id, @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody EventEngagementService.ReviewRequest request) {
        return engagement.review(id, UUID.fromString(jwt.getSubject()), request);
    }
}
