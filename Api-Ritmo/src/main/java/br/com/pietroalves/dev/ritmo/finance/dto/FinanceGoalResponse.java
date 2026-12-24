package br.com.pietroalves.dev.ritmo.finance.dto;

import br.com.pietroalves.dev.ritmo.finance.model.FinanceGoal;
import br.com.pietroalves.dev.ritmo.finance.model.GoalPlan;
import java.time.LocalDate;
import java.util.UUID;

/** Uma meta com o progresso calculado. */
public record FinanceGoalResponse(
        UUID id,
        String name,
        long targetCents,
        LocalDate targetDate,
        UUID accountId,
        long savedCents,
        int progress,
        long remainingCents,
        Long monthlyNeededCents) {

    public static FinanceGoalResponse from(FinanceGoal goal, long savedCents, GoalPlan plan) {
        return new FinanceGoalResponse(
                goal.getId(),
                goal.getName(),
                goal.getTargetCents(),
                goal.getTargetDate(),
                goal.getAccountId(),
                savedCents,
                plan.progress(),
                plan.remainingCents(),
                plan.monthlyNeededCents());
    }
}
