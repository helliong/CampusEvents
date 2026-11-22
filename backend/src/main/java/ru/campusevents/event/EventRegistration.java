package ru.campusevents.event;

import jakarta.persistence.*;
import ru.campusevents.user.AppUser;

import java.security.SecureRandom;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "event_registration")
public class EventRegistration {
    private static final char[] CODE_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ".toCharArray();
    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    @Id private UUID id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false) @JoinColumn(name = "event_id") private CampusEvent event;
    @ManyToOne(fetch = FetchType.LAZY, optional = false) @JoinColumn(name = "user_id") private AppUser user;
    @Enumerated(EnumType.STRING) @Column(nullable = false, length = 32) private RegistrationStatus status;
    @Column(name = "registered_at", nullable = false) private Instant registeredAt;
    @Column(name = "updated_at", nullable = false) private Instant updatedAt;
    @Column(name = "qr_token", unique = true) private UUID qrToken;
    @Column(name = "check_in_code", unique = true, length = 12) private String checkInCode;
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
    public String getCheckInCode() { return checkInCode; }
    public Instant getCheckedInAt() { return checkedInAt; }
    public void changeStatus(RegistrationStatus status, Instant now) {
        this.status = status;
        this.updatedAt = now;
        if (status == RegistrationStatus.CONFIRMED) {
            if (qrToken == null) qrToken = UUID.randomUUID();
            if (checkInCode == null) checkInCode = generateCheckInCode();
        }
    }
    public void putOnWaitlist(Instant now) { this.status = RegistrationStatus.WAITLISTED; this.updatedAt = now; }
    public void checkIn(Instant now) {
        this.status = RegistrationStatus.ATTENDED;
        this.checkedInAt = now;
        this.updatedAt = now;
    }

    private static String generateCheckInCode() {
        StringBuilder code = new StringBuilder(12);
        for (int index = 0; index < 10; index++) {
            if (index == 4 || index == 8) code.append('-');
            code.append(CODE_ALPHABET[SECURE_RANDOM.nextInt(CODE_ALPHABET.length)]);
        }
        return code.toString();
    }
}
