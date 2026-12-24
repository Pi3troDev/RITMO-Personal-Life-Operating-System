package br.com.pietroalves.dev.ritmo.health.model;

import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalTime;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** Uma noite de sono. Gravada por upsert no repositório. */
@Entity
@Table(name = "sleep_logs")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class SleepLog {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    private UUID userId;

    private LocalDate wokeOn;

    private LocalTime bedTime;

    private LocalTime wakeTime;

    private Integer quality;

    public SleepLog(UUID userId, LocalDate wokeOn, LocalTime bedTime, LocalTime wakeTime, Integer quality) {
        this.userId = userId;
        this.wokeOn = wokeOn;
        this.bedTime = bedTime;
        this.wakeTime = wakeTime;
        this.quality = quality;
    }

    /** Minutos entre deitar e acordar. Deitar depois da hora de acordar quer dizer que passou da meia-noite. */
    public int minutes() {
        int minutes = (int) Duration.between(bedTime, wakeTime).toMinutes();
        return minutes > 0 ? minutes : minutes + 24 * 60;
    }
}
