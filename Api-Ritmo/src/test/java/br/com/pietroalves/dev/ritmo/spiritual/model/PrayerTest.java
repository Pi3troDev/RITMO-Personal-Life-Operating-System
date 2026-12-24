package br.com.pietroalves.dev.ritmo.spiritual.model;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.LocalDate;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class PrayerTest {

    private static final LocalDate DAY = LocalDate.of(2026, 3, 1);

    @Test
    void keepsTheDayItWasAnsweredUntilItIsActiveAgain() {
        Prayer prayer = new Prayer(UUID.randomUUID());
        assertThat(prayer.getStatus()).isEqualTo(PrayerStatus.ACTIVE);

        prayer.change("Emprego", "", PrayerStatus.ANSWERED, "Fui chamado.", DAY);
        prayer.change("Emprego", "", PrayerStatus.ANSWERED, "Fui chamado.", DAY.plusDays(2));
        assertThat(prayer.getAnsweredOn()).isEqualTo(DAY);

        prayer.change("Emprego", "", PrayerStatus.ARCHIVED, "Fui chamado.", DAY.plusDays(3));
        assertThat(prayer.getAnsweredOn()).isEqualTo(DAY);

        prayer.change("Emprego", "", PrayerStatus.ACTIVE, "Fui chamado.", DAY.plusDays(4));
        assertThat(prayer.getAnsweredOn()).isNull();
        assertThat(prayer.getTestimony()).isEqualTo("Fui chamado.");
    }
}
