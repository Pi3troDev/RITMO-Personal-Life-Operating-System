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

/** Uma anotação de gratidão (diário com Deus). */
@Entity
@Table(name = "gratitude_entries")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class GratitudeEntry {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    private UUID userId;

    private LocalDate day;

    private String text;

    @CreationTimestamp
    private Instant createdAt;

    public GratitudeEntry(UUID userId) {
        this.userId = userId;
    }

    public void change(LocalDate newDay, String newText) {
        this.day = newDay;
        this.text = newText;
    }
}
