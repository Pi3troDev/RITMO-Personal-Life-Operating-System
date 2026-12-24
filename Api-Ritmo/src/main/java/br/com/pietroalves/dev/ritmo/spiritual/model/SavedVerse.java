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
import org.hibernate.annotations.CreationTimestamp;

/** Um versículo que a pessoa digitou para guardar. */
@Entity
@Table(name = "saved_verses")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class SavedVerse {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    private UUID userId;

    private String reference;

    private String text;

    private String note;

    @CreationTimestamp
    private Instant createdAt;

    public SavedVerse(UUID userId) {
        this.userId = userId;
    }

    public void change(String newReference, String newText, String newNote) {
        this.reference = newReference;
        this.text = newText;
        this.note = newNote;
    }
}
