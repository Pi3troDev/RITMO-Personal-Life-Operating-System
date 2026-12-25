package br.com.pietroalves.dev.ritmo.review.model;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.DayOfWeek;
import java.time.LocalDate;
import org.junit.jupiter.api.Test;

class ReviewPeriodTest {

    private static ReviewPeriod period(String start, String end) {
        return new ReviewPeriod(LocalDate.parse(start), LocalDate.parse(end));
    }

    @Test
    void theWeekStartsOnTheChosenDay() {
        LocalDate sunday = LocalDate.parse("2026-03-15");

        assertThat(ReviewPeriod.containing(ReviewType.WEEKLY, sunday, DayOfWeek.MONDAY))
                .isEqualTo(period("2026-03-09", "2026-03-15"));
        assertThat(ReviewPeriod.containing(ReviewType.WEEKLY, sunday, DayOfWeek.SUNDAY))
                .isEqualTo(period("2026-03-15", "2026-03-21"));
    }

    @Test
    void theMonthGoesFromTheFirstToTheLastDay() {
        assertThat(ReviewPeriod.containing(ReviewType.MONTHLY, LocalDate.parse("2024-02-10"), DayOfWeek.MONDAY))
                .isEqualTo(period("2024-02-01", "2024-02-29"));
    }

    @Test
    void aFinishedPeriodIsComparedWithTheWholePreviousOne() {
        LocalDate today = LocalDate.parse("2026-06-01");

        assertThat(period("2026-03-09", "2026-03-15").previous(ReviewType.WEEKLY, today))
                .isEqualTo(period("2026-03-02", "2026-03-08"));
        assertThat(period("2026-03-01", "2026-03-31").previous(ReviewType.MONTHLY, today))
                .isEqualTo(period("2026-02-01", "2026-02-28"));
    }

    @Test
    void aRunningPeriodIsComparedOnlyUpToTheSameDay() {
        ReviewPeriod week = period("2026-03-09", "2026-03-15");
        LocalDate wednesday = LocalDate.parse("2026-03-11");

        assertThat(week.isRunning(wednesday)).isTrue();
        assertThat(week.until(wednesday)).isEqualTo(period("2026-03-09", "2026-03-11"));
        assertThat(week.previous(ReviewType.WEEKLY, wednesday)).isEqualTo(period("2026-03-02", "2026-03-04"));
        // No dia 30, fevereiro não tem o "mesmo dia": conta o mês inteiro.
        assertThat(period("2026-03-01", "2026-03-31")
                        .previous(ReviewType.MONTHLY, LocalDate.parse("2026-03-30")))
                .isEqualTo(period("2026-02-01", "2026-02-28"));
    }

    @Test
    void theLastDayOfThePeriodClosesIt() {
        assertThat(period("2026-03-09", "2026-03-15").isRunning(LocalDate.parse("2026-03-15"))).isFalse();
    }
}
