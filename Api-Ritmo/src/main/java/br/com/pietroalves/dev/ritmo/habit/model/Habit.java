package br.com.pietroalves.dev.ritmo.habit.model;

import br.com.pietroalves.dev.ritmo.common.PaletteColor;
import br.com.pietroalves.dev.ritmo.habit.dto.HabitRequest;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.time.LocalTime;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;

/** Um hábito que o usuário quer manter. */
@Entity
@Table(name = "habits")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Habit {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    private UUID userId;

    private String name;

    private String icon;

    private PaletteColor color;

    private UUID areaId;

    private UUID goalId;

    private int weekdays;

    private TargetType targetType;

    private Integer targetValue;

    private String targetUnit;

    private LocalTime suggestedTime;

    private String notes;

    private HabitStatus status;

    @CreationTimestamp
    private Instant createdAt;

    public Habit(UUID userId) {
        this.userId = userId;
    }

    /** Aplica os dados do formulário. Meta só existe para duração e quantidade. */
    public void change(HabitRequest request) {
        this.name = request.name().strip();
        this.icon = request.icon();
        this.color = request.color() == null ? PaletteColor.JADE : request.color();
        this.areaId = request.areaId();
        this.weekdays = Weekdays.toMask(request.weekdays());
        this.targetType = request.targetType() == null ? TargetType.CHECK : request.targetType();
        this.targetValue = targetType == TargetType.CHECK ? null : request.targetValue();
        this.targetUnit = targetType == TargetType.CHECK ? null : request.targetUnit();
        this.suggestedTime = request.suggestedTime();
        this.notes = request.notes();
        this.status = request.status() == null ? HabitStatus.ACTIVE : request.status();
    }

    /** Vincula a um objetivo (ou desvincula, com {@code null}). Quem confere o dono é o service. */
    public void linkTo(UUID goal) {
        this.goalId = goal;
    }

    /** Os dias que valem a partir de agora: pausado ou arquivado não tem dia previsto. */
    public int effectiveWeekdays() {
        return status == HabitStatus.ACTIVE ? weekdays : 0;
    }
}
