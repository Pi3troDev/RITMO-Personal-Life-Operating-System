package br.com.pietroalves.dev.ritmo.finance.model;

import java.time.LocalDate;
import java.time.YearMonth;
import java.time.temporal.ChronoUnit;

/**
 * As contas de uma meta, só com inteiros.
 *
 * @param progress           de 0 a 100; só é 100 quando o valor foi alcançado
 * @param remainingCents     quanto falta
 * @param monthlyNeededCents quanto guardar por mês, contando o mês atual, para chegar no prazo; nulo sem
 *                           prazo, com o prazo vencido ou com a meta alcançada
 */
public record GoalPlan(int progress, long remainingCents, Long monthlyNeededCents) {

    /** Calcula a partir do guardado, do alvo, do prazo (ou nulo) e de hoje. */
    public static GoalPlan of(long savedCents, long targetCents, LocalDate targetDate, LocalDate today) {
        long saved = Math.max(0, savedCents);
        long remaining = Math.max(0, targetCents - saved);
        int progress = remaining == 0 ? 100 : (int) (Math.multiplyExact(saved, 100L) / targetCents);
        Long monthly = null;
        if (remaining > 0 && targetDate != null && !targetDate.isBefore(today)) {
            long months = ChronoUnit.MONTHS.between(YearMonth.from(today), YearMonth.from(targetDate)) + 1;
            monthly = Math.ceilDiv(remaining, months);
        }
        return new GoalPlan(progress, remaining, monthly);
    }
}
