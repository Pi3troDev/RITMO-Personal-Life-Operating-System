package br.com.pietroalves.dev.ritmo.goal.dto;

import br.com.pietroalves.dev.ritmo.common.PaletteColor;
import br.com.pietroalves.dev.ritmo.goal.model.GoalCategory;
import br.com.pietroalves.dev.ritmo.goal.model.GoalMilestone;
import br.com.pietroalves.dev.ritmo.goal.model.GoalStatus;
import br.com.pietroalves.dev.ritmo.goal.model.MetricKind;
import br.com.pietroalves.dev.ritmo.goal.model.ProgressMode;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/**
 * Um objetivo com o que está ligado a ele.
 *
 * @param progress          0 a 100, calculado conforme o modo
 * @param linkedAccountId   sempre nulo: finanças ainda não existem na API
 * @param history           sempre vazio: o histórico de progresso ainda não é guardado
 */
public record GoalResponse(
        UUID id,
        String name,
        String description,
        GoalCategory category,
        PaletteColor color,
        String icon,
        UUID areaId,
        GoalStatus status,
        LocalDate startDate,
        LocalDate targetDate,
        ProgressMode progressMode,
        int progress,
        Metric metric,
        UUID linkedAccountId,
        List<Milestone> milestones,
        List<UUID> habitIds,
        long openTaskCount,
        long doneTaskCount,
        Instant lastActivityAt,
        List<Object> history,
        Instant createdAt) {

    /** A meta numérica e onde se está. */
    public record Metric(MetricKind kind, BigDecimal current, BigDecimal target, String unit) {}

    /** Uma etapa. */
    public record Milestone(
            UUID id, String title, boolean done, LocalDate dueDate, Instant completedAt, int position) {

        public static Milestone from(GoalMilestone m) {
            return new Milestone(
                    m.getId(), m.getTitle(), m.getDoneAt() != null, m.getDueDate(), m.getDoneAt(), m.getPosition());
        }
    }
}
