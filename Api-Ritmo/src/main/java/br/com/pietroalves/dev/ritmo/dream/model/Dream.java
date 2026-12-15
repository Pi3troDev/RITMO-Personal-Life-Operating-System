package br.com.pietroalves.dev.ritmo.dream.model;

import br.com.pietroalves.dev.ritmo.dream.dto.DreamRequest;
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

/** Um sonho do mural. */
@Entity
@Table(name = "dreams")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Dream {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    private UUID userId;

    private String title;

    private String why;

    private LocalDate targetDate;

    private UUID goalId;

    private int manualProgress;

    private Instant achievedAt;

    private UUID imageVersion;

    @CreationTimestamp
    private Instant createdAt;

    public Dream(UUID userId) {
        this.userId = userId;
    }

    /**
     * Aplica o formulário inteiro: o que não veio volta ao padrão. A data da realização é marcada quando
     * o sonho passa a realizado e se mantém enquanto ele continuar assim.
     */
    public void change(DreamRequest request, Instant now) {
        this.title = request.title().strip();
        this.why = request.why() == null ? "" : request.why();
        this.targetDate = request.targetDate();
        this.goalId = request.goalId();
        this.manualProgress = request.manualProgress() == null ? 0 : request.manualProgress();
        if (!Boolean.TRUE.equals(request.achieved())) {
            this.achievedAt = null;
        } else if (achievedAt == null) {
            this.achievedAt = now;
        }
    }

    /**
     * De 0 a 100: realizado é 100; senão vale o objetivo ligado; sem objetivo, o que o usuário informou.
     *
     * @param goalProgress o progresso do objetivo ligado, ou nulo se não houver
     */
    public int progress(Integer goalProgress) {
        if (achievedAt != null) {
            return 100;
        }
        return goalProgress == null ? manualProgress : goalProgress;
    }

    /** Há uma foto nova: troca a versão. */
    public void imageReplaced() {
        this.imageVersion = UUID.randomUUID();
    }

    public void imageRemoved() {
        this.imageVersion = null;
    }
}
