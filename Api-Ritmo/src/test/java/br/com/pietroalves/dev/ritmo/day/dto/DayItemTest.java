package br.com.pietroalves.dev.ritmo.day.dto;

import static org.assertj.core.api.Assertions.assertThat;

import br.com.pietroalves.dev.ritmo.agenda.dto.AgendaItem;
import br.com.pietroalves.dev.ritmo.agenda.model.AgendaKind;
import br.com.pietroalves.dev.ritmo.agenda.model.EventStatus;
import java.time.Instant;
import org.junit.jupiter.api.Test;

class DayItemTest {

    private static AgendaItem event(boolean allDay, EventStatus status) {
        Instant start = Instant.parse("2026-12-13T03:00:00Z");
        return new AgendaItem(
                "google:g1", AgendaKind.GOOGLE, "g1", "Feriado", null, start, start.plusSeconds(86_400),
                allDay, status, false, false, null, null, null);
    }

    @Test
    void anAllDayEventHasNoTimeNorDuration() {
        DayItem item = DayItem.ofAgenda(event(true, EventStatus.SCHEDULED));

        assertThat(item.id()).isEqualTo("event:g1");
        assertThat(item.start()).isNull();
        assertThat(item.durationMinutes()).isNull();
        assertThat(item.status()).isEqualTo("pending");
    }

    @Test
    void theStatusFollowsTheEvent() {
        assertThat(DayItem.ofAgenda(event(false, EventStatus.CANCELLED)).status()).isEqualTo("skipped");
        assertThat(DayItem.ofAgenda(event(false, EventStatus.DONE)).status()).isEqualTo("done");
        assertThat(DayItem.ofAgenda(event(false, EventStatus.DONE)).durationMinutes()).isEqualTo(1440);
    }
}
