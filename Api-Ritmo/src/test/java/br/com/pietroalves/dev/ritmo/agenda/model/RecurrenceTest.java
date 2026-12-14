package br.com.pietroalves.dev.ritmo.agenda.model;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import br.com.pietroalves.dev.ritmo.common.InvalidRequestException;
import java.time.LocalDate;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullAndEmptySource;
import org.junit.jupiter.params.provider.ValueSource;

class RecurrenceTest {

    // 2026-12-07 é segunda-feira.
    private static final LocalDate MONDAY = LocalDate.of(2026, 12, 7);

    @ParameterizedTest
    @NullAndEmptySource
    @ValueSource(strings = {"   "})
    void blankMeansDoesNotRepeat(String rule) {
        assertThat(Recurrence.parse(rule)).isNull();
    }

    @Test
    void dailyRepeatsEveryDayButNeverBeforeTheFirstOne() {
        Recurrence daily = Recurrence.parse("FREQ=DAILY");

        assertThat(daily.occursOn(MONDAY, MONDAY)).isTrue();
        assertThat(daily.occursOn(MONDAY.plusDays(45), MONDAY)).isTrue();
        assertThat(daily.occursOn(MONDAY.minusDays(1), MONDAY)).isFalse();
    }

    @Test
    void weeklyWithoutDaysRepeatsOnTheSameWeekdayAsTheFirstEvent() {
        Recurrence weekly = Recurrence.parse("FREQ=WEEKLY");

        assertThat(weekly.occursOn(MONDAY.plusWeeks(3), MONDAY)).isTrue();
        assertThat(weekly.occursOn(MONDAY.plusDays(1), MONDAY)).isFalse();
    }

    @Test
    void weekdaysPresetSkipsTheWeekend() {
        Recurrence weekdays = Recurrence.parse("FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR");

        assertThat(weekdays.occursOn(MONDAY.plusDays(4), MONDAY)).isTrue(); // sexta
        assertThat(weekdays.occursOn(MONDAY.plusDays(5), MONDAY)).isFalse(); // sábado
        assertThat(weekdays.occursOn(MONDAY.plusDays(6), MONDAY)).isFalse(); // domingo
    }

    @Test
    void isCaseInsensitiveAndIgnoresSurroundingSpaces() {
        assertThat(Recurrence.parse("  freq=weekly;byday=sa  ").occursOn(MONDAY.plusDays(5), MONDAY)).isTrue();
    }

    @ParameterizedTest
    @ValueSource(strings = {
        "FREQ=MONTHLY", "FREQ=YEARLY", "FREQ=HOURLY", "FREQ=DAILY;INTERVAL=2", "FREQ=DAILY;COUNT=5",
        "FREQ=DAILY;BYDAY=MO", "FREQ=WEEKLY;BYDAY=XX", "FREQ=WEEKLY;BYDAY=MO,MO", "FREQ=WEEKLY;BYDAY=",
        "FREQ=DAILY;FREQ=WEEKLY", "BYDAY=MO", "FREQ", "FREQ=", "garbage", "FREQ=DAILY;"
    })
    void rejectsAnythingOutsideTheSupportedRules(String rule) {
        assertThatThrownBy(() -> Recurrence.parse(rule)).isInstanceOf(InvalidRequestException.class);
    }
}
