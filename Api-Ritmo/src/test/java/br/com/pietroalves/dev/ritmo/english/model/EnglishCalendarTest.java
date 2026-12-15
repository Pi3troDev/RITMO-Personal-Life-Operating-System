package br.com.pietroalves.dev.ritmo.english.model;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import br.com.pietroalves.dev.ritmo.common.InvalidRequestException;
import java.time.LocalDate;
import java.util.Set;
import org.junit.jupiter.api.Test;

class EnglishCalendarTest {

    private static LocalDate day(String date) {
        return LocalDate.parse(date);
    }

    @Test
    void theWeekStartsOnMonday() {
        assertThat(EnglishCalendar.weekStart(day("2026-12-14"))).isEqualTo(day("2026-12-14")); // segunda
        assertThat(EnglishCalendar.weekStart(day("2026-12-16"))).isEqualTo(day("2026-12-14")); // quarta
        assertThat(EnglishCalendar.weekStart(day("2026-12-20"))).isEqualTo(day("2026-12-14")); // domingo
        assertThat(EnglishCalendar.weekStart(day("2026-12-21"))).isEqualTo(day("2026-12-21")); // outra semana
    }

    @Test
    void absurdDatesAreRefused() {
        assertThat(EnglishCalendar.requireReasonable(day("2026-12-15"))).isEqualTo(day("2026-12-15"));
        assertThatCode(() -> EnglishCalendar.requireReasonable(day("2000-01-01"))).doesNotThrowAnyException();
        assertThatCode(() -> EnglishCalendar.requireReasonable(day("2100-12-31"))).doesNotThrowAnyException();
        assertThatThrownBy(() -> EnglishCalendar.requireReasonable(day("1999-12-31")))
                .isInstanceOf(InvalidRequestException.class);
        assertThatThrownBy(() -> EnglishCalendar.requireReasonable(day("2101-01-01")))
                .isInstanceOf(InvalidRequestException.class);
        assertThatThrownBy(() -> EnglishCalendar.requireReasonable(LocalDate.of(999999999, 1, 1)))
                .isInstanceOf(InvalidRequestException.class);
    }

    @Test
    void aPeriodHasOneToMaxDays() {
        LocalDate from = day("2026-01-01");

        assertThatCode(() -> EnglishCalendar.requirePeriod(from, from, 400)).doesNotThrowAnyException();
        assertThatCode(() -> EnglishCalendar.requirePeriod(from, from.plusDays(399), 400))
                .doesNotThrowAnyException();
        assertThatThrownBy(() -> EnglishCalendar.requirePeriod(from, from.plusDays(400), 400))
                .isInstanceOf(InvalidRequestException.class);
        assertThatThrownBy(() -> EnglishCalendar.requirePeriod(from, from.minusDays(1), 400))
                .isInstanceOf(InvalidRequestException.class);
        assertThatThrownBy(() -> EnglishCalendar.requirePeriod(from, LocalDate.of(999999999, 1, 1), 400))
                .isInstanceOf(InvalidRequestException.class);
    }

    @Test
    void theStreakCountsConsecutiveDaysEndingToday() {
        Set<LocalDate> active = Set.of(day("2026-12-13"), day("2026-12-14"), day("2026-12-15"));

        assertThat(EnglishCalendar.streak(active, day("2026-12-15"))).isEqualTo(3);
    }

    @Test
    void anEmptyTodayDoesNotBreakTheStreakYet() {
        Set<LocalDate> active = Set.of(day("2026-12-13"), day("2026-12-14"));

        assertThat(EnglishCalendar.streak(active, day("2026-12-15"))).isEqualTo(2);
    }

    @Test
    void aMissedDayBreaksTheStreak() {
        Set<LocalDate> active = Set.of(day("2026-12-11"), day("2026-12-12"), day("2026-12-14"), day("2026-12-15"));

        assertThat(EnglishCalendar.streak(active, day("2026-12-15"))).isEqualTo(2);
        // Hoje vazio e ontem vazio: acabou.
        assertThat(EnglishCalendar.streak(Set.of(day("2026-12-13")), day("2026-12-15"))).isZero();
        assertThat(EnglishCalendar.streak(Set.of(), day("2026-12-15"))).isZero();
    }

    @Test
    void futureDaysDoNotCount() {
        Set<LocalDate> active = Set.of(day("2026-12-15"), day("2026-12-16"));

        assertThat(EnglishCalendar.streak(active, day("2026-12-15"))).isEqualTo(1);
    }
}
