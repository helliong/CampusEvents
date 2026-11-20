package ru.campusevents.event;

import jakarta.persistence.*;
import ru.campusevents.user.AppUser;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "user_notification")
public class UserNotification {
    @Id private UUID id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false) @JoinColumn(name = "user_id") private AppUser user;
    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "event_id") private CampusEvent event;
    @Column(nullable = false, length = 32) private String type;
    @Column(nullable = false, length = 240) private String title;
    @Column(nullable = false, length = 800) private String message;
    @Column(name = "deduplication_key", nullable = false, length = 240) private String deduplicationKey;
    @Column(name = "read_at") private Instant readAt;
    @Column(name = "created_at", nullable = false) private Instant createdAt;

    protected UserNotification() {}
    public UserNotification(UUID id, AppUser user, CampusEvent event, String type, String title,
                            String message, String deduplicationKey, Instant createdAt) {
        this.id = id; this.user = user; this.event = event; this.type = type; this.title = title;
        this.message = message; this.deduplicationKey = deduplicationKey; this.createdAt = createdAt;
    }
    public UUID getId() { return id; }
    public CampusEvent getEvent() { return event; }
    public AppUser getUser() { return user; }
    public String getType() { return type; }
    public String getTitle() { return title; }
    public String getMessage() { return message; }
    public Instant getReadAt() { return readAt; }
    public Instant getCreatedAt() { return createdAt; }
    public void markRead(Instant now) { if (readAt == null) readAt = now; }
}
