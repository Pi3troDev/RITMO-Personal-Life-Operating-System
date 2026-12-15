package br.com.pietroalves.dev.ritmo.study.model;

import br.com.pietroalves.dev.ritmo.study.dto.StudySessionRequest;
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

/** O registro do que foi estudado num dia. */
@Entity
@Table(name = "study_sessions")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class StudySession {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    private UUID userId;

    private UUID trackId;

    private UUID topicId;

    private LocalDate day;

    private int minutes;

    private String title;

    private String notes;

    @CreationTimestamp
    private Instant createdAt;

    public StudySession(UUID userId) {
        this.userId = userId;
    }

    /**
     * Aplica o formulário.
     *
     * @param ownedTrackId a trilha já conferida (e deduzida do tópico, se preciso) por quem chama
     */
    public void change(StudySessionRequest request, UUID ownedTrackId) {
        this.trackId = ownedTrackId;
        this.topicId = request.topicId();
        this.day = request.date();
        this.minutes = request.minutes();
        this.title = request.title().strip();
        this.notes = request.notes() == null ? "" : request.notes();
    }
}
