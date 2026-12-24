package br.com.pietroalves.dev.ritmo.spiritual.model;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;

/** Um momento de oração registrado. */
@Entity
@Table(name = "prayer_logs")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class PrayerLog {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    private UUID userId;

    private UUID requestId;

    private LocalDate prayedOn;

    private Integer minutes;

    private String note;

    @CreationTimestamp
    private Instant createdAt;

    public PrayerLog(UUID userId, UUID requestId, LocalDate prayedOn, Integer minutes, String note) {
        this.userId = userId;
        this.requestId = requestId;
        this.prayedOn = prayedOn;
        this.minutes = minutes;
        this.note = note;
    }
}
