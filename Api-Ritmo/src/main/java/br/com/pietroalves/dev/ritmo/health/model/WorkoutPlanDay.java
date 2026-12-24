package br.com.pietroalves.dev.ritmo.health.model;

import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** O treino planejado para um dia da semana. Gravado por upsert no repositório. */
@Entity
@Table(name = "workout_plan_days")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class WorkoutPlanDay {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    private UUID userId;

    /** 1 = segunda ... 7 = domingo. */
    private int weekday;

    private String title;

    private WorkoutType type;

    private String details;
}
