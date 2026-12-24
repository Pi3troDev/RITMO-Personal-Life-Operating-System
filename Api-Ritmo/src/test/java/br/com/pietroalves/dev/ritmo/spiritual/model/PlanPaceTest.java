package br.com.pietroalves.dev.ritmo.spiritual.model;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.LocalDate;
import org.junit.jupiter.api.Test;

class PlanPaceTest {

    private static final LocalDate TODAY = LocalDate.of(2026, 3, 1);

    @Test
    void dividesWhatIsLeftByTheDaysIncludingToday() {
        assertThat(PlanPace.of(260, 0, TODAY.plusDays(89), TODAY)).isEqualTo(new PlanPace(90, 3));
        assertThat(PlanPace.of(10, 7, TODAY, TODAY)).isEqualTo(new PlanPace(1, 3));
    }

    @Test
    void hasNoPaceWhenFinishedOrLate() {
        assertThat(PlanPace.of(10, 10, TODAY, TODAY).chaptersPerDay()).isNull();
        assertThat(PlanPace.of(10, 1, TODAY.minusDays(3), TODAY)).isEqualTo(new PlanPace(0, null));
    }
}
