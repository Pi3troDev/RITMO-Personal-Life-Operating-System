package br.com.pietroalves.dev.ritmo.study.model;

import br.com.pietroalves.dev.ritmo.common.PaletteColor;
import br.com.pietroalves.dev.ritmo.study.dto.TrackRequest;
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

/** Um assunto grande que se estuda, como Java ou Inglês. */
@Entity
@Table(name = "study_tracks")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class StudyTrack {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    private UUID userId;

    private String name;

    private String description;

    private PaletteColor color;

    private UUID goalId;

    private Integer weeklyTargetMinutes;

    private TrackStatus status;

    @CreationTimestamp
    private Instant createdAt;

    public StudyTrack(UUID userId) {
        this.userId = userId;
    }

    /** Aplica o formulário inteiro: o que não veio volta ao padrão. */
    public void change(TrackRequest request) {
        this.name = request.name().strip();
        this.description = request.description();
        this.color = request.color() == null ? PaletteColor.JADE : request.color();
        this.goalId = request.goalId();
        this.weeklyTargetMinutes = request.weeklyTargetMinutes();
        this.status = request.status() == null ? TrackStatus.ACTIVE : request.status();
    }
}
