package br.com.pietroalves.dev.ritmo.health.model;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class SleepLogTest {

    private static int minutes(String bed, String wake) {
        LocalDate day = LocalDate.of(2026, 12, 16);
        return new SleepLog(
                        UUID.randomUUID(), day, LocalTime.parse(bed), LocalTime.parse(wake), null)
                .minutes();
    }

    @Test
    void countsAcrossMidnight() {
        assertThat(minutes("23:30", "07:00")).isEqualTo(450);
    }

    @Test
    void countsWithinTheSameDay() {
        assertThat(minutes("01:00", "08:15")).isEqualTo(435);
    }
}
