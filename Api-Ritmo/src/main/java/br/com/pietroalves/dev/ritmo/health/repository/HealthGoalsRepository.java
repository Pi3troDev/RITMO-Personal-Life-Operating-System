package br.com.pietroalves.dev.ritmo.health.repository;

import br.com.pietroalves.dev.ritmo.health.model.HealthGoals;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

/** Acesso à tabela {@code health_goals}; a chave é o próprio dono. */
public interface HealthGoalsRepository extends JpaRepository<HealthGoals, UUID> {

    /** Cria ou substitui as metas em um único comando. */
    @Modifying(clearAutomatically = true)
    @Query(
            value = """
                    INSERT INTO health_goals (user_id, water_goal_ml, weekly_workouts)
                    VALUES (:userId, :water, :workouts)
                    ON CONFLICT (user_id)
                    DO UPDATE SET water_goal_ml = EXCLUDED.water_goal_ml,
                                  weekly_workouts = EXCLUDED.weekly_workouts
                    """,
            nativeQuery = true)
    void upsert(
            @Param("userId") UUID userId,
            @Param("water") Integer water,
            @Param("workouts") Integer workouts);
}
