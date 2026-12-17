package br.com.pietroalves.dev.ritmo.reading.model;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.LocalDate;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class ReadingPaceTest {

    private static final LocalDate TODAY = LocalDate.of(2026, 12, 16);

    private static ReadingLog log(int daysAgo, int startPage, int endPage) {
        return new ReadingLog(UUID.randomUUID(), UUID.randomUUID(), TODAY.minusDays(daysAgo), startPage, endPage);
    }

    @Test
    void paceCountsEveryCalendarDaySinceTheFirstReading() {
        // 30 páginas em 4 dias (há 3 dias, ontem parado, hoje).
        assertThat(ReadingPace.pagesPerDay(List.of(log(3, 0, 20), log(0, 20, 30)), TODAY)).isEqualTo(7.5);
        assertThat(ReadingPace.pagesPerDay(List.of(), TODAY)).isZero();
    }

    @Test
    void finishDateRoundsUp() {
        assertThat(ReadingPace.finishDate(21, 10, TODAY)).isEqualTo(TODAY.plusDays(3));
    }

    @Test
    void streakIsNotBrokenByATodayStillWithoutReading() {
        Set<LocalDate> days = Set.of(TODAY.minusDays(1), TODAY.minusDays(2), TODAY.minusDays(4));

        assertThat(ReadingPace.streak(days, TODAY)).isEqualTo(2);
        assertThat(ReadingPace.streak(days, TODAY.plusDays(1))).isZero();
        assertThat(ReadingPace.streak(Set.of(TODAY), TODAY)).isEqualTo(1);
    }
}
