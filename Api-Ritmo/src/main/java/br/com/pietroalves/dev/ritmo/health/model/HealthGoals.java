package br.com.pietroalves.dev.ritmo.health.model;


import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** As metas escolhidas pela pessoa; nulo quer dizer sem meta. */
@Entity
@Table(name = "health_goals")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class HealthGoals {

    @Id
    private UUID userId;

    private Integer waterGoalMl;

    private Integer weeklyWorkouts;

    public HealthGoals(UUID userId, Integer waterGoalMl, Integer weeklyWorkouts) {
        this.userId = userId;
        this.waterGoalMl = waterGoalMl;
        this.weeklyWorkouts = weeklyWorkouts;
    }
}
