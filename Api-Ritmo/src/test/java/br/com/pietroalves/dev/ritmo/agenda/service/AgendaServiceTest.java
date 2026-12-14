package br.com.pietroalves.dev.ritmo.agenda.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

import br.com.pietroalves.dev.ritmo.agenda.dto.AgendaItem;
import br.com.pietroalves.dev.ritmo.agenda.model.AgendaKind;
import br.com.pietroalves.dev.ritmo.agenda.model.Event;
import br.com.pietroalves.dev.ritmo.agenda.model.EventDetails;
import br.com.pietroalves.dev.ritmo.agenda.model.EventStatus;
import br.com.pietroalves.dev.ritmo.agenda.repository.EventRepository;
import br.com.pietroalves.dev.ritmo.common.InvalidRequestException;
import br.com.pietroalves.dev.ritmo.google.dto.GoogleEvent;
import br.com.pietroalves.dev.ritmo.google.service.GoogleCalendarService;
import br.com.pietroalves.dev.ritmo.task.dto.TaskResponse;
import br.com.pietroalves.dev.ritmo.task.model.Priority;
import br.com.pietroalves.dev.ritmo.task.model.StatusCategory;
import br.com.pietroalves.dev.ritmo.task.service.TaskService;
import br.com.pietroalves.dev.ritmo.user.model.User;
import br.com.pietroalves.dev.ritmo.user.model.UserSettings;
import br.com.pietroalves.dev.ritmo.user.repository.UserSettingsRepository;
import br.com.pietroalves.dev.ritmo.user.service.UserZone;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class AgendaServiceTest {

    @Mock
    EventRepository events;

    @Mock
    TaskService tasks;

    @Mock
    UserSettingsRepository settings;

    @Mock
    GoogleCalendarService google; // sem stub: devolve lista vazia, como um usuário que não conectou

    AgendaService service;

    private final UUID userId = UUID.randomUUID();

    @BeforeEach
    void defaultTimezoneIsSaoPaulo() {
        service = new AgendaService(events, tasks, new UserZone(settings), google);
        // São Paulo = UTC-3 (sem horário de verão desde 2019).
        useTimezone("America/Sao_Paulo");
    }

    private void useTimezone(String zone) {
        UserSettings userSettings = new UserSettings(new User("a@b.com", "hash", "A"));
        userSettings.setTimezone(zone);
        org.mockito.Mockito.lenient().when(settings.findById(userId)).thenReturn(Optional.of(userSettings));
    }

    private Event event(String title, String start, String end, String recurrence) {
        return new Event(userId, new EventDetails(title, null, null, Instant.parse(start), Instant.parse(end), false,
                null, recurrence, null));
    }

    private void givenEvents(Event... found) {
        when(events.findRelevant(any(), any(), any())).thenReturn(List.of(found));
        org.mockito.Mockito.lenient().when(tasks.scheduledBetween(any(), any(), any())).thenReturn(List.of());
    }

    private TaskResponse task(String start, Integer estimate, StatusCategory status) {
        UUID board = UUID.randomUUID();
        return new TaskResponse(UUID.randomUUID(), "Estudar", null, status, Priority.NONE, 0, board,
                UUID.randomUUID(), null, null, null, null, Instant.parse(start), estimate, 0,
                List.of(), null, null, null, null);
    }

    @Test
    void aSingleEventInsideThePeriodAppearsOnce() {
        givenEvents(event("Dentista", "2026-12-11T13:00:00Z", "2026-12-11T14:00:00Z", null));

        List<AgendaItem> items = service.between(userId, LocalDate.of(2026, 12, 7), LocalDate.of(2026, 12, 13));

        assertThat(items).hasSize(1);
        assertThat(items.get(0).kind()).isEqualTo(AgendaKind.EVENT);
        assertThat(items.get(0).recurring()).isFalse();
    }

    @Test
    void aSingleEventOutsideThePeriodIsLeftOut() {
        givenEvents(event("Antigo", "2026-11-01T13:00:00Z", "2026-11-01T14:00:00Z", null));

        assertThat(service.between(userId, LocalDate.of(2026, 12, 7), LocalDate.of(2026, 12, 13))).isEmpty();
    }

    @Test
    void aWeekdaySeriesIsExpandedOnlyOnWeekdaysFromItsFirstDay() {
        // Começa na quarta 2026-12-09 às 09:00 (12:00Z). Período: segunda 7 a domingo 13.
        givenEvents(event("Daily", "2026-12-09T12:00:00Z", "2026-12-09T12:30:00Z",
                "FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR"));

        List<AgendaItem> items = service.between(userId, LocalDate.of(2026, 12, 7), LocalDate.of(2026, 12, 13));

        // Segunda 7 e terça 8 são antes do início da série; sobram quarta, quinta e sexta.
        assertThat(items).extracting(AgendaItem::start).containsExactly(
                Instant.parse("2026-12-09T12:00:00Z"),
                Instant.parse("2026-12-10T12:00:00Z"),
                Instant.parse("2026-12-11T12:00:00Z"));
        assertThat(items).allMatch(AgendaItem::recurring);
        assertThat(items.get(0).id()).isNotEqualTo(items.get(1).id());
        assertThat(items.get(0).end()).isEqualTo(Instant.parse("2026-12-09T12:30:00Z"));
    }

    @Test
    void theUsersTimezoneDecidesWhichDayAnOccurrenceBelongsTo() {
        // 02:00Z de terça = 23:00 de segunda em São Paulo: para o usuário é segunda.
        givenEvents(event("Noite", "2026-12-08T02:00:00Z", "2026-12-08T03:00:00Z", "FREQ=WEEKLY"));

        List<AgendaItem> items = service.between(userId, LocalDate.of(2026, 12, 7), LocalDate.of(2026, 12, 14));

        // Repete toda segunda (local) às 23:00 local = 02:00Z do dia seguinte.
        assertThat(items).extracting(AgendaItem::start).containsExactly(
                Instant.parse("2026-12-08T02:00:00Z"), Instant.parse("2026-12-15T02:00:00Z"));
    }

    @Test
    void anInvalidOrMissingTimezoneFallsBackToUtc() {
        useTimezone("Mars/Olympus");
        givenEvents(event("X", "2026-12-11T13:00:00Z", "2026-12-11T14:00:00Z", null));

        assertThat(service.between(userId, LocalDate.of(2026, 12, 11), LocalDate.of(2026, 12, 11))).hasSize(1);

        when(settings.findById(userId)).thenReturn(Optional.empty());
        assertThat(service.between(userId, LocalDate.of(2026, 12, 11), LocalDate.of(2026, 12, 11))).hasSize(1);
    }

    @Test
    void scheduledTasksEnterTheAgendaWithTheirEstimateOrThirtyMinutes() {
        when(events.findRelevant(any(), any(), any())).thenReturn(List.of());
        when(tasks.scheduledBetween(any(), any(), any())).thenReturn(List.of(
                task("2026-12-11T13:00:00Z", 90, StatusCategory.TODO),
                task("2026-12-11T18:00:00Z", null, StatusCategory.DONE)));

        List<AgendaItem> items = service.between(userId, LocalDate.of(2026, 12, 11), LocalDate.of(2026, 12, 11));

        assertThat(items).extracting(AgendaItem::kind).containsOnly(AgendaKind.TASK);
        assertThat(items.get(0).end()).isEqualTo(Instant.parse("2026-12-11T14:30:00Z"));
        assertThat(items.get(0).status()).isEqualTo(EventStatus.SCHEDULED);
        assertThat(items.get(1).end()).isEqualTo(Instant.parse("2026-12-11T18:30:00Z"));
        assertThat(items.get(1).status()).isEqualTo(EventStatus.DONE);
    }

    @Test
    void itemsAreSortedByStartAndOverlapsAreFlagged() {
        givenEvents(
                event("Tarde", "2026-12-11T18:00:00Z", "2026-12-11T19:00:00Z", null),
                event("Manhã A", "2026-12-11T12:00:00Z", "2026-12-11T13:00:00Z", null),
                event("Manhã B", "2026-12-11T12:30:00Z", "2026-12-11T13:30:00Z", null));

        List<AgendaItem> items = service.between(userId, LocalDate.of(2026, 12, 11), LocalDate.of(2026, 12, 11));

        assertThat(items).extracting(AgendaItem::title).containsExactly("Manhã A", "Manhã B", "Tarde");
        assertThat(items).extracting(AgendaItem::conflict).containsExactly(true, true, false);
    }

    @Test
    void googleEventsAppearAsReadOnlyBlocksAndCanConflictWithLocalOnes() {
        givenEvents(event("Aula", "2026-12-11T12:00:00Z", "2026-12-11T13:00:00Z", null));
        when(google.eventsBetween(any(), any(), any(), any())).thenReturn(List.of(
                new GoogleEvent("g-1", "Dentista", Instant.parse("2026-12-11T12:30:00Z"),
                        Instant.parse("2026-12-11T13:30:00Z"), false, "Clínica"),
                new GoogleEvent("g-2", "Feriado", Instant.parse("2026-12-11T03:00:00Z"),
                        Instant.parse("2026-12-12T03:00:00Z"), true, null)));

        List<AgendaItem> items = service.between(userId, LocalDate.of(2026, 12, 11), LocalDate.of(2026, 12, 11));

        assertThat(items).extracting(AgendaItem::kind)
                .containsExactly(AgendaKind.GOOGLE, AgendaKind.EVENT, AgendaKind.GOOGLE);
        AgendaItem dentist = items.get(2);
        assertThat(dentist.title()).isEqualTo("Dentista");
        assertThat(dentist.refId()).isEqualTo("g-1");
        assertThat(dentist.location()).isEqualTo("Clínica");
        assertThat(dentist.areaId()).isNull();
        assertThat(dentist.recurring()).isFalse();
        // O evento do Google cruza com o evento local: os dois são marcados. O de dia inteiro não conta.
        assertThat(items).extracting(AgendaItem::conflict).containsExactly(false, true, true);
    }

    @Test
    void rejectsAnInvertedPeriod() {
        assertThatThrownBy(() -> service.between(userId, LocalDate.of(2026, 12, 11), LocalDate.of(2026, 12, 10)))
                .isInstanceOf(InvalidRequestException.class);
    }

    @Test
    void rejectsAPeriodLongerThanTheLimit() {
        LocalDate from = LocalDate.of(2026, 1, 1);

        assertThatThrownBy(() -> service.between(userId, from, from.plusDays(AgendaService.MAX_RANGE_DAYS)))
                .isInstanceOf(InvalidRequestException.class);
    }

    @Test
    void acceptsAPeriodOfExactlyTheLimit() {
        givenEvents();
        LocalDate from = LocalDate.of(2026, 1, 1);

        assertThat(service.between(userId, from, from.plusDays(AgendaService.MAX_RANGE_DAYS - 1))).isEmpty();
    }

    @Test
    void refusesToBuildAnAbsurdlyLargeAgenda() {
        // 100 séries diárias x 62 dias = 6.200 blocos, acima do limite de 5.000.
        Event[] many = new Event[100];
        for (int i = 0; i < many.length; i++) {
            many[i] = event("S" + i, "2026-01-01T12:00:00Z", "2026-01-01T12:10:00Z", "FREQ=DAILY");
        }
        givenEvents(many);
        LocalDate from = LocalDate.of(2026, 2, 1);

        assertThatThrownBy(() -> service.between(userId, from, from.plusDays(AgendaService.MAX_RANGE_DAYS - 1)))
                .isInstanceOf(InvalidRequestException.class);
    }
}
