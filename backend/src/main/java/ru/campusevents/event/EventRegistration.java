package ru.campusevents.event;

import jakarta.persistence.*;
import ru.campusevents.user.AppUser;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "event_registration")
public class EventRegistration {
    @Id private UUID id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false) @JoinColumn(name = "event_id") private CampusEvent event;
    @ManyToOne(fetch = FetchType.LAZY, optional = false) @JoinColumn(name = "user_id") private AppUser user;
    @Enumerated(EnumType.STRING) @Column(nullable = false, length = 32) private RegistrationStatus status;
    @Column(name = "registered_at", nullable = false) private Instant registeredAt;
    @Column(name = "updated_at", nullable = false) private Instant updatedAt;
    @Column(name = "qr_token", unique = true) private UUID qrToken;
    @Column(name = "checked_in_at") private Instant checkedInAt;

    protected EventRegistration() {}
    public EventRegistration(UUID id, CampusEvent event, AppUser user, Instant now) {
        this.id = id; this.event = event; this.user = user; this.status = RegistrationStatus.PENDING;
        this.registeredAt = now; this.updatedAt = now;
    }
    public UUID getId() { return id; }
    public CampusEvent getEvent() { return event; }
    public AppUser getUser() { return user; }
    public RegistrationStatus getStatus() { return status; }
    public Instant getRegisteredAt() { return registeredAt; }
    public Instant getUpdatedAt() { return updatedAt; }
    public UUID getQrToken() { return qrToken; }
    public Instant getCheckedInAt() { return checkedInAt; }
    public void changeStatus(RegistrationStatus status, Instant now) {
        this.status = status;
        this.updatedAt = now;
        if (status == RegistrationStatus.CONFIRMED && qrToken == null) qrToken = UUID.randomUUID();
    }
    public void putOnWaitlist(Instant now) { this.status = RegistrationStatus.WAITLISTED; this.updatedAt = now; }
    public void checkIn(Instant now) {
        this.status = RegistrationStatus.ATTENDED;
        this.checkedInAt = now;
        this.updatedAt = now;
    }
}
