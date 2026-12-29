package br.com.pietroalves.dev.ritmo.notification.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import br.com.pietroalves.dev.ritmo.agenda.dto.AgendaItem;
import br.com.pietroalves.dev.ritmo.agenda.model.AgendaKind;
import br.com.pietroalves.dev.ritmo.agenda.model.EventStatus;
import br.com.pietroalves.dev.ritmo.agenda.service.AgendaService;
import br.com.pietroalves.dev.ritmo.english.dto.SettingsResponse;
import br.com.pietroalves.dev.ritmo.english.service.EnglishSettingsService;
import br.com.pietroalves.dev.ritmo.finance.dto.RecurrenceResponse;
import br.com.pietroalves.dev.ritmo.finance.model.TransactionType;
import br.com.pietroalves.dev.ritmo.finance.service.RecurrenceService;
import br.com.pietroalves.dev.ritmo.habit.dto.DayHabit;
import br.com.pietroalves.dev.ritmo.habit.model.CheckinStatus;
import br.com.pietroalves.dev.ritmo.habit.service.HabitService;
import br.com.pietroalves.dev.ritmo.notification.model.Notice;
import br.com.pietroalves.dev.ritmo.notification.model.NoticeType;
import br.com.pietroalves.dev.ritmo.notification.model.NotificationPreferences;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;

/** As regras de cada fonte de avisos, sem subir o Spring. */
class NoticeSourcesTest {

    private static final ZoneId ZONE = ZoneId.of("America/Sao_Paulo");
    private static final LocalDate TODAY = LocalDate.of(2026, 12, 16);
    /** 09:00 em São Paulo. */
    private static final Instant NOW = Instant.parse("2026-12-16T12:00:00Z");

    private final UUID userId = UUID.randomUUID();

    private NoticeContext context(LocalTime dayStart) {
        NotificationPreferences preferences = new NotificationPreferences(userId);
        preferences.change(true, true, true, true, true, true, true, dayStart);
        return new NoticeContext(userId, ZONE, TODAY, NOW, preferences);
    }

    private static AgendaItem item(AgendaKind kind, String title, String start, EventStatus status) {
        Instant from = Instant.parse(start);
        return new AgendaItem(
                title, kind, "g".repeat(300), title, null, from, from.plusSeconds(3600), false, status,
                false, false, null, null, null);
    }

    @Test
    void dayRemindersWaitForTheChosenTimeInTheUsersZone() {
        HabitService habits = mock(HabitService.class);
        when(habits.forDay(userId, TODAY)).thenReturn(List.of(
                new DayHabit(UUID.randomUUID(), "Ler", null, null),
                new DayHabit(UUID.randomUUID(), "Feito", null, CheckinStatus.DONE)));
        HabitNoticeService source = new HabitNoticeService(habits);

        assertThat(source.find(context(LocalTime.of(10, 0)))).isEmpty();
        assertThat(source.find(context(LocalTime.of(9, 0))))
                .extracting(Notice::title)
                .containsExactly("Ler");
    }

    @Test
    void separatesEnglishClassesAndSkipsWhatIsOverOrCancelled() {
        AgendaService agenda = mock(AgendaService.class);
        EnglishSettingsService english = mock(EnglishSettingsService.class);
        when(english.get(userId)).thenReturn(new SettingsResponse(List.of("English"), null, null, null, null));
        when(agenda.between(userId, TODAY, TODAY.plusDays(1))).thenReturn(List.of(
                item(AgendaKind.GOOGLE, "ENGLISH class", "2026-12-16T22:00:00Z", EventStatus.SCHEDULED),
                item(AgendaKind.EVENT, "Dentista", "2026-12-16T13:00:00Z", EventStatus.SCHEDULED),
                item(AgendaKind.EVENT, "Já passou", "2026-12-16T10:00:00Z", EventStatus.SCHEDULED),
                item(AgendaKind.EVENT, "Cancelado", "2026-12-16T13:00:00Z", EventStatus.CANCELLED),
                item(AgendaKind.TASK, "Tarefa agendada", "2026-12-16T13:00:00Z", EventStatus.SCHEDULED)));

        List<Notice> notices = new AgendaNoticeService(agenda, english).find(context(LocalTime.MIDNIGHT));

        assertThat(notices).extracting(Notice::title).containsExactly("ENGLISH class", "Dentista");
        assertThat(notices).extracting(Notice::type).containsExactly(NoticeType.ENGLISH, NoticeType.EVENT);
        assertThat(notices.getFirst().time()).isEqualTo(LocalTime.of(19, 0));
        // Id longo do Google não estoura a coluna da chave.
        assertThat(notices.getFirst().key().length()).isLessThanOrEqualTo(80);
    }

    @Test
    void doesNotReadEnglishSettingsWhenThatNoticeIsOff() {
        EnglishSettingsService english = mock(EnglishSettingsService.class);
        NotificationPreferences preferences = new NotificationPreferences(userId);
        preferences.change(true, true, false, true, true, true, true, LocalTime.MIDNIGHT);

        new AgendaNoticeService(mock(AgendaService.class), english)
                .find(new NoticeContext(userId, ZONE, TODAY, NOW, preferences));

        verifyNoInteractions(english);
    }

    @Test
    void warnsOnlyAboutExpensesNotYetLaunchedAndMarksTheLateOnes() {
        RecurrenceService recurrences = mock(RecurrenceService.class);
        when(recurrences.list(userId, "2026-12")).thenReturn(List.of(
                bill("Atrasada", TransactionType.EXPENSE, true, TODAY.minusDays(1), null),
                bill("A vencer", TransactionType.EXPENSE, true, TODAY.plusDays(1), null),
                bill("Paga", TransactionType.EXPENSE, true, TODAY, UUID.randomUUID()),
                bill("Salário", TransactionType.INCOME, true, TODAY, null),
                bill("Desativada", TransactionType.EXPENSE, false, TODAY, null)));

        List<Notice> notices = new BillNoticeService(recurrences).find(context(LocalTime.MIDNIGHT));

        assertThat(notices).extracting(Notice::title).containsExactly("Atrasada", "A vencer");
        assertThat(notices).extracting(Notice::overdue).containsExactly(true, false);
        assertThat(notices).extracting(Notice::period).containsOnly("2026-12");
    }

    @Test
    void aDeadlineComesBackOnceWhenItExpires() {
        UUID id = UUID.randomUUID();
        Notice before = Deadlines.notice(NoticeType.GOAL, id, "Meta", TODAY, TODAY);
        Notice after = Deadlines.notice(NoticeType.GOAL, id, "Meta", TODAY, TODAY.plusDays(1));
        Notice later = Deadlines.notice(NoticeType.GOAL, id, "Meta", TODAY, TODAY.plusDays(30));

        assertThat(after.key()).isNotEqualTo(before.key()).isEqualTo(later.key());
    }

    private static RecurrenceResponse bill(
            String name, TransactionType type, boolean active, LocalDate due, UUID transaction) {
        return new RecurrenceResponse(
                UUID.randomUUID(), type, name, 100, null, UUID.randomUUID(), due.getDayOfMonth(), active, due,
                transaction);
    }
}
