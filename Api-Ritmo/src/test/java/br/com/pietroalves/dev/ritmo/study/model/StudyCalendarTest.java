package br.com.pietroalves.dev.ritmo.study.model;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import br.com.pietroalves.dev.ritmo.common.InvalidRequestException;
import java.time.LocalDate;
import java.util.Set;
import org.junit.jupiter.api.Test;

class StudyCalendarTest {

    private static final LocalDate WEDNESDAY = LocalDate.of(2025, 3, 12);

    @Test
    void theWeekStartsOnMonday() {
        LocalDate monday = LocalDate.of(2025, 3, 10);

        assertThat(StudyCalendar.weekStart(monday)).isEqualTo(monday);
        assertThat(StudyCalendar.weekStart(WEDNESDAY)).isEqualTo(monday);
        assertThat(StudyCalendar.weekStart(LocalDate.of(2025, 3, 16))).isEqualTo(monday);
    }

    @Test
    void theStreakEndsOnTheDayOrTheDayBeforeWhileItIsNotOver() {
        Set<LocalDate> studied = Set.of(
                WEDNESDAY.minusDays(1), WEDNESDAY.minusDays(2), WEDNESDAY.minusDays(4));

        assertThat(StudyCalendar.streak(studied, WEDNESDAY)).isEqualTo(2);
        assertThat(StudyCalendar.streak(studied, WEDNESDAY.minusDays(1))).isEqualTo(2);
        assertThat(StudyCalendar.streak(studied, WEDNESDAY.plusDays(1))).isZero();
        assertThat(StudyCalendar.streak(Set.of(), WEDNESDAY)).isZero();
    }

    @Test
    void refusesAbsurdDates() {
        assertThat(StudyCalendar.requireReasonable(WEDNESDAY)).isEqualTo(WEDNESDAY);
        assertThatThrownBy(() -> StudyCalendar.requireReasonable(LocalDate.of(1999, 12, 31)))
                .isInstanceOf(InvalidRequestException.class);
        assertThatThrownBy(() -> StudyCalendar.requireReasonable(LocalDate.MAX))
                .isInstanceOf(InvalidRequestException.class);
    }
}
