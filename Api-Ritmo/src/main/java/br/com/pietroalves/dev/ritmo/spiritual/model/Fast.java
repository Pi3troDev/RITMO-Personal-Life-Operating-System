package br.com.pietroalves.dev.ritmo.spiritual.model;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** Um jejum registrado. Sem data de fim, está em andamento. */
@Entity
@Table(name = "fasts")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Fast {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    private UUID userId;

    private String type;

    private Instant startedAt;

    private Instant endedAt;

    private String purpose;

    private String notes;

    public Fast(UUID userId) {
        this.userId = userId;
    }

    public void change(String newType, Instant start, Instant end, String newPurpose, String newNotes) {
        this.type = newType;
        this.startedAt = start;
        this.endedAt = end;
        this.purpose = newPurpose;
        this.notes = newNotes;
    }

    public void end(Instant when) {
        this.endedAt = when;
    }

    public boolean isOngoing() {
        return endedAt == null;
    }
}
