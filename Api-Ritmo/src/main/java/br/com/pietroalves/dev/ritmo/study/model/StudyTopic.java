package br.com.pietroalves.dev.ritmo.study.model;

import br.com.pietroalves.dev.ritmo.study.dto.TopicRequest;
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

/** Algo, dentro de uma trilha, que se planeja estudar. */
@Entity
@Table(name = "study_topics")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class StudyTopic {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    private UUID userId;

    private UUID trackId;

    private String title;

    private TopicStatus status;

    private LocalDate plannedFor;

    private String link;

    private Instant completedAt;

    @CreationTimestamp
    private Instant createdAt;

    public StudyTopic(UUID userId, UUID trackId) {
        this.userId = userId;
        this.trackId = trackId;
    }

    /** Aplica o formulário. Concluir de novo não muda a data da primeira vez; reabrir a apaga. */
    public void change(TopicRequest request, Instant now) {
        this.title = request.title().strip();
        this.status = request.status() == null ? TopicStatus.PLANNED : request.status();
        this.plannedFor = request.plannedFor();
        this.link = request.link();
        if (status != TopicStatus.DONE) {
            this.completedAt = null;
        } else if (completedAt == null) {
            this.completedAt = now;
        }
    }

    /** Uma sessão foi registrada aqui: o que só estava planejado passa a estar em estudo. */
    public void start() {
        if (status == TopicStatus.PLANNED) {
            this.status = TopicStatus.STUDYING;
        }
    }
}
