package br.com.pietroalves.dev.ritmo.agenda.service;

import static org.assertj.core.api.Assertions.assertThat;

import br.com.pietroalves.dev.ritmo.agenda.dto.AgendaItem;
import br.com.pietroalves.dev.ritmo.agenda.model.AgendaKind;
import br.com.pietroalves.dev.ritmo.agenda.model.EventStatus;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class ConflictDetectorTest {

    private static final Instant NINE = Instant.parse("2026-12-11T09:00:00Z");

    private static AgendaItem item(String title, int startMinute, int endMinute, EventStatus status, boolean allDay) {
        return new AgendaItem(
                title, AgendaKind.EVENT, UUID.randomUUID().toString(), title, null, NINE.plusSeconds(startMinute * 60L),
                NINE.plusSeconds(endMinute * 60L), allDay, status, false, false, null, null, null);
    }

    private static AgendaItem item(String title, int startMinute, int endMinute) {
        return item(title, startMinute, endMinute, EventStatus.SCHEDULED, false);
    }

    @Test
    void flagsBothBlocksThatOverlap() {
        List<AgendaItem> result = ConflictDetector.flag(List.of(item("a", 0, 60), item("b", 30, 90)));

        assertThat(result).extracting(AgendaItem::conflict).containsExactly(true, true);
    }

    @Test
    void blocksThatOnlyTouchDoNotConflict() {
        List<AgendaItem> result = ConflictDetector.flag(List.of(item("a", 0, 60), item("b", 60, 120)));

        assertThat(result).extracting(AgendaItem::conflict).containsExactly(false, false);
    }

    @Test
    void aLongBlockConflictsWithEverythingInsideIt() {
        List<AgendaItem> result =
                ConflictDetector.flag(List.of(item("long", 0, 240), item("x", 30, 60), item("y", 90, 120)));

        assertThat(result).extracting(AgendaItem::conflict).containsExactly(true, true, true);
    }

    @Test
    void onlyTheOverlappingOnesAreFlagged() {
        List<AgendaItem> result =
                ConflictDetector.flag(List.of(item("a", 0, 60), item("b", 30, 90), item("c", 300, 360)));

        assertThat(result).extracting(AgendaItem::conflict).containsExactly(true, true, false);
    }

    @Test
    void cancelledAndAllDayBlocksNeverConflict() {
        List<AgendaItem> result = ConflictDetector.flag(List.of(
                item("meeting", 0, 60),
                item("cancelled", 10, 50, EventStatus.CANCELLED, false),
                item("holiday", 0, 600, EventStatus.SCHEDULED, true)));

        assertThat(result).extracting(AgendaItem::conflict).containsExactly(false, false, false);
    }

    @Test
    void keepsTheOrderAndHandlesAnEmptyList() {
        assertThat(ConflictDetector.flag(List.of())).isEmpty();
        assertThat(ConflictDetector.flag(List.of(item("a", 0, 10), item("b", 20, 30))))
                .extracting(AgendaItem::title)
                .containsExactly("a", "b");
    }
}
