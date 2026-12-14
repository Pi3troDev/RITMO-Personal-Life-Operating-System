package br.com.pietroalves.dev.ritmo.habit.model;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.NavigableMap;
import java.util.TreeMap;
import org.junit.jupiter.api.Test;

/** Sequências: o que conta, o que não conta e o que quebra. */
class HabitStatsTest {

    /** Domingo, 13/12/2026. */
    private static final LocalDate TODAY = LocalDate.of(2026, 12, 13);

    private static final int EVERY_DAY = 127;

    private final Map<LocalDate, CheckinStatus> marks = new HashMap<>();

    private static NavigableMap<LocalDate, Integer> since(int daysAgo, int mask) {
        return new TreeMap<>(Map.of(TODAY.minusDays(daysAgo), mask));
    }

    private void done(int... daysAgo) {
        for (int back : daysAgo) {
            marks.put(TODAY.minusDays(back), CheckinStatus.DONE);
        }
    }

    @Test
    void todayOpenDoesNotBreakTheStreak() {
        done(1, 2, 3);

        HabitStats stats = HabitStats.of(since(3, EVERY_DAY), marks, TODAY);

        assertThat(stats).isEqualTo(new HabitStats(3, 3, 1.0));
    }

    @Test
    void aMissedDayStartsAgainButKeepsTheBest() {
        done(0, 1, 3, 4, 5);

        HabitStats stats = HabitStats.of(since(5, EVERY_DAY), marks, TODAY);

        assertThat(stats.currentStreak()).isEqualTo(2);
        assertThat(stats.bestStreak()).isEqualTo(3);
        assertThat(stats.rate30d()).isEqualTo(5.0 / 6);
    }

    @Test
    void aDayOffNeitherCountsNorBreaks() {
        done(0, 2);
        marks.put(TODAY.minusDays(1), CheckinStatus.SKIPPED);

        HabitStats stats = HabitStats.of(since(2, EVERY_DAY), marks, TODAY);

        assertThat(stats).isEqualTo(new HabitStats(2, 2, 1.0));
    }

    @Test
    void partialIsNotDone() {
        done(2);
        marks.put(TODAY.minusDays(1), CheckinStatus.PARTIAL);

        assertThat(HabitStats.of(since(2, EVERY_DAY), marks, TODAY).currentStreak()).isZero();
    }

    @Test
    void onlyScheduledDaysCount() {
        int monWedFri = Weekdays.toMask(List.of(1, 3, 5));
        done(2, 4, 6); // sexta, quarta, segunda

        assertThat(HabitStats.of(since(6, monWedFri), marks, TODAY)).isEqualTo(new HabitStats(3, 3, 1.0));
    }

    @Test
    void changingTheDaysOrPausingDoesNotRewriteThePast() {
        NavigableMap<LocalDate, Integer> rules = since(6, EVERY_DAY);
        rules.put(TODAY.minusDays(3), 0); // pausado há três dias
        done(4, 5, 6);

        assertThat(HabitStats.of(rules, marks, TODAY)).isEqualTo(new HabitStats(3, 3, 1.0));
    }

    @Test
    void daysRegisteredBeforeTheHabitExistedAlsoCount() {
        done(0, 1, 2);

        assertThat(HabitStats.of(since(0, EVERY_DAY), marks, TODAY).currentStreak()).isEqualTo(3);
    }

    @Test
    void masksRoundTrip() {
        assertThat(Weekdays.fromMask(Weekdays.toMask(List.of(6, 0, 3)))).containsExactly(0, 3, 6);
        assertThat(Weekdays.contains(Weekdays.toMask(List.of(0)), TODAY)).isTrue();
    }
}
