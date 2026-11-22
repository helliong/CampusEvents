package ru.campusevents.event;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/admin")
public class AdminEventController {
    private final AdminEventService service;
    private final EventEngagementService engagement;
    public AdminEventController(AdminEventService service, EventEngagementService engagement) {
        this.service = service; this.engagement = engagement;
    }

    @GetMapping("/events")
    List<EventService.EventResponse> events() { return service.findAll(); }

    @GetMapping("/categories")
    List<EventService.CategoryResponse> categories() { return service.categories(); }

    @GetMapping("/tags")
    List<EventService.TagResponse> tags() { return service.tags(); }

    @PostMapping("/events") @ResponseStatus(HttpStatus.CREATED)
    EventService.EventResponse create(@Valid @RequestBody AdminEventService.EventWriteRequest request,
                                      @org.springframework.security.core.annotation.AuthenticationPrincipal Jwt jwt) {
        return service.create(request, UUID.fromString(jwt.getSubject()));
    }

    @PutMapping("/events/{id}")
    EventService.EventResponse update(@PathVariable UUID id,
                                      @Valid @RequestBody AdminEventService.EventWriteRequest request) {
        return service.update(id, request);
    }

    @PostMapping("/events/{id}/publish")
    EventService.EventResponse publish(@PathVariable UUID id) { return service.changeStatus(id, EventStatus.PUBLISHED); }

    @PostMapping("/events/{id}/cancel")
    EventService.EventResponse cancel(@PathVariable UUID id) { return service.changeStatus(id, EventStatus.CANCELLED); }

    @GetMapping("/events/{id}/registrations")
    List<AdminEventService.RegistrationResponse> registrations(@PathVariable UUID id) { return service.registrations(id); }

    @PatchMapping("/registrations/{id}")
    AdminEventService.RegistrationResponse updateRegistration(@PathVariable UUID id,
            @RequestBody RegistrationStatusRequest request) { return service.updateRegistration(id, request.status()); }

    @PostMapping("/check-in")
    AdminEventService.RegistrationResponse checkIn(@Valid @RequestBody CheckInRequest request) {
        return engagement.checkIn(request.token());
    }

    record RegistrationStatusRequest(RegistrationStatus status) {}
    record CheckInRequest(@NotBlank @Size(max = 64) String token) {}
}
