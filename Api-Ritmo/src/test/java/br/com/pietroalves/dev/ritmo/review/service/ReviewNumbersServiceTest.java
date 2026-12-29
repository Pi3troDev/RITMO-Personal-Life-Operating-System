package br.com.pietroalves.dev.ritmo.review.service;

import static org.assertj.core.api.Assertions.assertThat;

import br.com.pietroalves.dev.ritmo.review.dto.ReviewNumbers;
import br.com.pietroalves.dev.ritmo.review.model.ReviewPeriod;
import br.com.pietroalves.dev.ritmo.review.repository.ReviewNumbersStore.HabitMark;
import br.com.pietroalves.dev.ritmo.review.repository.ReviewNumbersStore.HabitRule;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;

/** Hábitos previstos e feitos de uma semana. */
class ReviewNumbersServiceTest {

    private static final int EVERY_DAY = 127;
    private static final ReviewPeriod WEEK =
            new ReviewPeriod(LocalDate.parse("2026-03-09"), LocalDate.parse("2026-03-15"));

    private final UUID habit = UUID.randomUUID();

    private HabitRule rule(String from, int weekdays) {
        return new HabitRule(habit, LocalDate.parse(from), weekdays);
    }

    private HabitMark mark(String day, String status) {
        return new HabitMark(habit, LocalDate.parse(day), status);
    }

    @Test
    void dayOffLeavesTheExpectedCount() {
        ReviewNumbers.Habits habits = ReviewNumbersService.count(
                List.of(rule("2026-01-01", EVERY_DAY)),
                List.of(mark("2026-03-09", "done"), mark("2026-03-10", "skipped"), mark("2026-03-11", "partial")),
                WEEK);

        assertThat(habits).isEqualTo(new ReviewNumbers.Habits(1, 6, 1));
    }

    @Test
    void daysBeforeTheHabitExistedAreNotExpected() {
        ReviewNumbers.Habits habits = ReviewNumbersService.count(
                List.of(rule("2026-03-13", EVERY_DAY)), List.of(mark("2026-03-13", "done")), WEEK);

        assertThat(habits.expected()).isEqualTo(3);
    }

    @Test
    void eachDayFollowsTheRuleOfItsTime() {
        // Todo dia até quarta; a partir de quinta, pausado (nenhum dia).
        ReviewNumbers.Habits habits = ReviewNumbersService.count(
                List.of(rule("2026-01-01", EVERY_DAY), rule("2026-03-12", 0)),
                List.of(mark("2026-03-09", "done")),
                WEEK);

        assertThat(habits.expected()).isEqualTo(3);
    }
}
