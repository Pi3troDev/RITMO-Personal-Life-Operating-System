package br.com.pietroalves.dev.ritmo.agenda.model;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import br.com.pietroalves.dev.ritmo.common.InvalidRequestException;
import java.time.Instant;
import org.junit.jupiter.api.Test;

class EventDetailsTest {

    private static final Instant START = Instant.parse("2026-12-11T09:00:00Z");

    private static EventDetails details(Instant end, String recurrence) {
        return new EventDetails("Reunião", null, null, START, end, false, null, recurrence, null);
    }

    @Test
    void endMustBeAfterStart() {
        assertThatThrownBy(() -> details(START, null)).isInstanceOf(InvalidRequestException.class);
        assertThatThrownBy(() -> details(START.minusSeconds(1), null)).isInstanceOf(InvalidRequestException.class);
        assertThat(details(START.plusSeconds(1), null).end()).isAfter(START);
    }

    @Test
    void rejectsAnUnsupportedRecurrence() {
        assertThatThrownBy(() -> details(START.plusSeconds(60), "FREQ=MONTHLY"))
                .isInstanceOf(InvalidRequestException.class);
    }

    @Test
    void aBlankRecurrenceBecomesNull() {
        assertThat(details(START.plusSeconds(60), "  ").recurrence()).isNull();
        assertThat(details(START.plusSeconds(60), "FREQ=DAILY").recurrence()).isEqualTo("FREQ=DAILY");
    }
}
