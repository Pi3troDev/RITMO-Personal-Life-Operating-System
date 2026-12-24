package br.com.pietroalves.dev.ritmo.health.model;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class WeeklyActivityTest {

    /** Uma quarta-feira. */
    private static final LocalDate TODAY = LocalDate.of(2026, 12, 16);

    private static WorkoutLog log(LocalDate date, int minutes, Integer meters) {
        WorkoutLog log = new WorkoutLog(UUID.randomUUID());
        log.change(date, WorkoutType.WALK, "Caminhada", minutes, meters, null, null);
        return log;
    }

    @Test
    void theWeekGoesFromMondayToSunday() {
        assertThat(WeeklyActivity.startOf(TODAY)).isEqualTo(LocalDate.of(2026, 12, 14));
        assertThat(WeeklyActivity.startOf(LocalDate.of(2026, 12, 14))).isEqualTo(LocalDate.of(2026, 12, 14));
        assertThat(WeeklyActivity.startOf(LocalDate.of(2026, 12, 20))).isEqualTo(LocalDate.of(2026, 12, 14));
    }

    @Test
    void sumsEachWeekAndKeepsTheEmptyOnes() {
        List<WeeklyActivity> weeks = WeeklyActivity.lastWeeks(
                List.of(
                        log(TODAY, 30, 2500),
                        log(TODAY.minusDays(2), 45, null),
                        log(TODAY.minusDays(14), 20, 1000),
                        log(TODAY.minusDays(100), 99, 9000)),
                TODAY,
                3);

        assertThat(weeks).containsExactly(
                new WeeklyActivity(LocalDate.of(2026, 11, 30), 1, 20, 1000),
                new WeeklyActivity(LocalDate.of(2026, 12, 7), 0, 0, 0),
                new WeeklyActivity(LocalDate.of(2026, 12, 14), 2, 75, 2500));
    }
}
