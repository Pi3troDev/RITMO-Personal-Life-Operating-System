package br.com.pietroalves.dev.ritmo.health.service;

import br.com.pietroalves.dev.ritmo.health.dto.GoalsRequest;
import br.com.pietroalves.dev.ritmo.health.dto.GoalsResponse;
import br.com.pietroalves.dev.ritmo.health.model.HealthGoals;
import br.com.pietroalves.dev.ritmo.health.repository.HealthGoalsRepository;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** As metas pessoais de água e de treinos por semana. */
@Service
public class HealthGoalService {

    private final HealthGoalsRepository goals;

    public HealthGoalService(HealthGoalsRepository goals) {
        this.goals = goals;
    }

    @Transactional(readOnly = true)
    public GoalsResponse get(UUID userId) {
        return GoalsResponse.from(goals.findById(userId).orElseGet(() -> new HealthGoals(userId, null, null)));
    }

    @Transactional
    public GoalsResponse save(UUID userId, GoalsRequest request) {
        goals.upsert(userId, request.waterGoalMl(), request.weeklyWorkouts());
        return GoalsResponse.from(new HealthGoals(userId, request.waterGoalMl(), request.weeklyWorkouts()));
    }
}
