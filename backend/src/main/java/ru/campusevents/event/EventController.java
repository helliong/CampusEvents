package ru.campusevents.event;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/events")
public class EventController {
    private final EventService events;
    private final EventEngagementService engagement;

    public EventController(EventService events, EventEngagementService engagement) {
        this.events = events;
        this.engagement = engagement;
    }

    @GetMapping
    public List<EventService.EventResponse> findAll() {
        return events.findPublished();
    }

    @GetMapping("/{slug}")
    public EventService.EventResponse findBySlug(@PathVariable String slug) {
        return events.findPublishedBySlug(slug);
    }

    @GetMapping("/{id}/reviews")
    public List<EventEngagementService.ReviewResponse> reviews(@PathVariable UUID id) {
        return engagement.reviews(id);
    }
}
