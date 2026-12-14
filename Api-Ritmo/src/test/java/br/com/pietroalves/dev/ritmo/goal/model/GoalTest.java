package br.com.pietroalves.dev.ritmo.goal.model;

import static org.assertj.core.api.Assertions.assertThat;

import br.com.pietroalves.dev.ritmo.goal.dto.GoalRequest;
import java.math.BigDecimal;
import java.util.UUID;
import org.junit.jupiter.api.Test;

/** O cálculo do progresso em cada modo. */
class GoalTest {

    private static Goal goal(ProgressMode mode, GoalRequest.Metric metric) {
        Goal goal = new Goal(UUID.randomUUID());
        goal.change(new GoalRequest(
                " Viagem ", null, GoalCategory.PERSONAL, null, "plane", null, null, mode, metric, null, null, null));
        return goal;
    }

    @Test
    void stepsCountOnlyWholePercentages() {
        Goal goal = goal(ProgressMode.MILESTONES, null);

        assertThat(goal.progress(0, 0)).isZero();
        assertThat(goal.progress(2, 3)).isEqualTo(66);
        assertThat(goal.progress(3, 3)).isEqualTo(100);
        assertThat(goal.getName()).isEqualTo("Viagem");
    }

    @Test
    void aNumberNeverPassesOneHundredAndOnlyReachesItAtTheTarget() {
        Goal goal = goal(ProgressMode.METRIC, new GoalRequest.Metric(MetricKind.COUNT, new BigDecimal("12"), "livros"));

        goal.advance(new BigDecimal("11.99"));
        assertThat(goal.progress(0, 0)).isEqualTo(99);
        goal.advance(new BigDecimal("20"));
        assertThat(goal.progress(0, 0)).isEqualTo(100);
    }

    @Test
    void theInformedPercentageIsCapped() {
        Goal goal = goal(ProgressMode.MANUAL, null);

        goal.advance(new BigDecimal("140"));

        assertThat(goal.progress(0, 0)).isEqualTo(100);
        assertThat(goal.getMetricTarget()).isNull();
    }
}
