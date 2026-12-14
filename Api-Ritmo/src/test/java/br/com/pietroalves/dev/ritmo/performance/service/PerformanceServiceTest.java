package br.com.pietroalves.dev.ritmo.performance.service;

import static org.assertj.core.api.Assertions.assertThat;

import br.com.pietroalves.dev.ritmo.performance.service.PerformanceService.Comparison;
import java.time.LocalDate;
import org.junit.jupiter.api.Test;

/** Com que período cada semana e mês são comparados. */
class PerformanceServiceTest {

    private static LocalDate date(String iso) {
        return LocalDate.parse(iso);
    }

    private static Comparison previous(String from, String to, String today) {
        return PerformanceService.previous(date(from), date(to), date(today));
    }

    @Test
    void aFinishedWeekIsComparedWithTheWholeWeekBefore() {
        assertThat(previous("2026-12-07", "2026-12-13", "2026-12-20"))
                .isEqualTo(new Comparison(date("2026-11-30"), date("2026-12-06"), false));
    }

    @Test
    void theRunningWeekIsComparedUpToTheSameDay() {
        assertThat(previous("2026-12-07", "2026-12-13", "2026-12-09"))
                .isEqualTo(new Comparison(date("2026-11-30"), date("2026-12-02"), true));
    }

    @Test
    void aMonthIsComparedWithThePreviousCalendarMonth() {
        assertThat(previous("2026-03-01", "2026-03-31", "2026-05-01"))
                .isEqualTo(new Comparison(date("2026-02-01"), date("2026-02-28"), false));
    }

    @Test
    void theRunningMonthDoesNotPassTheEndOfAShorterPreviousMonth() {
        assertThat(previous("2026-03-01", "2026-03-31", "2026-03-30"))
                .isEqualTo(new Comparison(date("2026-02-01"), date("2026-02-28"), true));
        assertThat(previous("2026-12-01", "2026-12-31", "2026-12-13"))
                .isEqualTo(new Comparison(date("2026-11-01"), date("2026-11-13"), true));
    }

    @Test
    void theLastDayOfThePeriodComparesTheWholeOne() {
        assertThat(previous("2026-12-07", "2026-12-13", "2026-12-13").toDate()).isFalse();
    }
}
