package ru.campusevents.event;

import jakarta.persistence.*;
import ru.campusevents.user.AppUser;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "event_review")
public class EventReview {
    @Id private UUID id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false) @JoinColumn(name = "event_id") private CampusEvent event;
    @ManyToOne(fetch = FetchType.LAZY, optional = false) @JoinColumn(name = "user_id") private AppUser user;
    @Column(nullable = false) private int rating;
    @Column(nullable = false, length = 1200) private String comment;
    @Column(name = "created_at", nullable = false) private Instant createdAt;
    @Column(name = "updated_at", nullable = false) private Instant updatedAt;

    protected EventReview() {}
    public EventReview(UUID id, CampusEvent event, AppUser user, int rating, String comment, Instant now) {
        this.id = id; this.event = event; this.user = user; this.createdAt = now;
        update(rating, comment, now);
    }
    public void update(int rating, String comment, Instant now) { this.rating = rating; this.comment = comment; this.updatedAt = now; }
    public UUID getId() { return id; }
    public CampusEvent getEvent() { return event; }
    public AppUser getUser() { return user; }
    public int getRating() { return rating; }
    public String getComment() { return comment; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
