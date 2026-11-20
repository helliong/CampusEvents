package ru.campusevents.event;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/events")
public class EventController {
    private final EventService events;

    public EventController(EventService events) {
        this.events = events;
    }

    @GetMapping
    public List<EventService.EventResponse> findAll() {
        return events.findPublished();
    }

    @GetMapping("/{slug}")
    public EventService.EventResponse findBySlug(@PathVariable String slug) {
        return events.findPublishedBySlug(slug);
    }
}
