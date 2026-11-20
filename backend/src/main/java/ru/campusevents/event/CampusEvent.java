package ru.campusevents.event;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.JoinTable;
import jakarta.persistence.ManyToMany;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OrderColumn;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@Entity
@Table(name = "event")
public class CampusEvent {
    @Id
    private UUID id;

    @Column(nullable = false, unique = true, length = 160)
    private String slug;

    @Column(nullable = false, length = 240)
    private String title;

    @Column(nullable = false, length = 600)
    private String summary;

    @Column(nullable = false, columnDefinition = "text")
    private String description;

    @Column(name = "starts_at", nullable = false)
    private Instant startsAt;

    @Column(name = "ends_at", nullable = false)
    private Instant endsAt;

    @Column(nullable = false, length = 240)
    private String location;

    private Integer capacity;

    @Column(name = "registration_required", nullable = false)
    private boolean registrationRequired;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 32)
    private EventStatus status;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "category_id", nullable = false)
    private EventCategory category;

    @Column(name = "organizer_id")
    private UUID organizerId;

    @ElementCollection(fetch = FetchType.LAZY)
    @CollectionTable(name = "event_program_item", joinColumns = @JoinColumn(name = "event_id"))
    @OrderColumn(name = "position")
    @Column(name = "item", nullable = false, length = 500)
    private List<String> program = new ArrayList<>();

    @ManyToMany(fetch = FetchType.LAZY)
    @JoinTable(
            name = "event_tag_link",
            joinColumns = @JoinColumn(name = "event_id"),
            inverseJoinColumns = @JoinColumn(name = "tag_id")
    )
    private Set<EventTag> tags = new LinkedHashSet<>();

    protected CampusEvent() {
    }

    public CampusEvent(UUID id, String slug, String title, String summary, String description,
                       Instant startsAt, Instant endsAt, String location, Integer capacity,
                       boolean registrationRequired, EventStatus status, EventCategory category,
                       UUID organizerId, List<String> program) {
        this.id = id;
        update(slug, title, summary, description, startsAt, endsAt, location, capacity,
                registrationRequired, category, program);
        this.status = status;
        this.organizerId = organizerId;
    }

    public void update(String slug, String title, String summary, String description,
                       Instant startsAt, Instant endsAt, String location, Integer capacity,
                       boolean registrationRequired, EventCategory category, List<String> program) {
        this.slug = slug;
        this.title = title;
        this.summary = summary;
        this.description = description;
        this.startsAt = startsAt;
        this.endsAt = endsAt;
        this.location = location;
        this.capacity = capacity;
        this.registrationRequired = registrationRequired;
        this.category = category;
        this.program.clear();
        this.program.addAll(program);
    }

    public void changeStatus(EventStatus status) { this.status = status; }
    public void replaceTags(Set<EventTag> values) { this.tags.clear(); this.tags.addAll(values); }

    public UUID getId() { return id; }
    public String getSlug() { return slug; }
    public String getTitle() { return title; }
    public String getSummary() { return summary; }
    public String getDescription() { return description; }
    public Instant getStartsAt() { return startsAt; }
    public Instant getEndsAt() { return endsAt; }
    public String getLocation() { return location; }
    public Integer getCapacity() { return capacity; }
    public boolean isRegistrationRequired() { return registrationRequired; }
    public EventStatus getStatus() { return status; }
    public EventCategory getCategory() { return category; }
    public UUID getOrganizerId() { return organizerId; }
    public List<String> getProgram() { return program; }
    public Set<EventTag> getTags() { return tags; }
}
