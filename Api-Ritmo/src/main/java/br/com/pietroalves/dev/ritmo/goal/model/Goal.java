package br.com.pietroalves.dev.ritmo.goal.model;

import br.com.pietroalves.dev.ritmo.common.PaletteColor;
import br.com.pietroalves.dev.ritmo.goal.dto.GoalRequest;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

/** Um resultado que o usuário quer alcançar. */
@Entity
@Table(name = "goals")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Goal {

    private static final BigDecimal HUNDRED = BigDecimal.valueOf(100);

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    private UUID userId;

    private String name;

    private String description;

    private GoalCategory category;

    private PaletteColor color;

    private String icon;

    private UUID areaId;

    private GoalStatus status;

    private LocalDate targetDate;

    private ProgressMode progressMode;

    private int manualProgress;

    private MetricKind metricKind;

    private BigDecimal metricCurrent = BigDecimal.ZERO;

    private BigDecimal metricTarget;

    private String metricUnit;

    @CreationTimestamp
    private Instant createdAt;

    @UpdateTimestamp
    private Instant updatedAt;

    public Goal(UUID userId) {
        this.userId = userId;
    }

    /** Aplica o formulário. O número só existe quando o progresso é medido por ele. */
    public void change(GoalRequest request) {
        this.name = request.name().strip();
        this.description = request.description();
        this.category = request.category();
        this.color = request.color() == null ? PaletteColor.JADE : request.color();
        this.icon = request.icon();
        this.areaId = request.areaId();
        this.status = request.status() == null ? GoalStatus.ACTIVE : request.status();
        this.targetDate = request.targetDate();
        this.progressMode = request.progressMode();
        GoalRequest.Metric metric = progressMode == ProgressMode.METRIC ? request.metric() : null;
        this.metricKind = metric == null ? null : metric.kind();
        this.metricTarget = metric == null ? null : metric.target();
        this.metricUnit = metric == null ? null : metric.unit();
    }

    /** Atualiza onde se está: o número atual ou, no modo informado, a porcentagem. */
    public void advance(BigDecimal value) {
        if (progressMode == ProgressMode.METRIC) {
            this.metricCurrent = value;
        } else {
            this.manualProgress = value.min(HUNDRED).intValue();
        }
    }

    /** De 0 a 100, arredondado para baixo: 100 só quando chegou mesmo. */
    public int progress(long milestonesDone, long milestonesTotal) {
        return switch (progressMode) {
            case MANUAL -> manualProgress;
            case MILESTONES -> milestonesTotal == 0 ? 0 : (int) (milestonesDone * 100 / milestonesTotal);
            case METRIC -> metricCurrent.multiply(HUNDRED)
                    .divide(metricTarget, 0, RoundingMode.DOWN)
                    .min(HUNDRED)
                    .intValue();
        };
    }
}
