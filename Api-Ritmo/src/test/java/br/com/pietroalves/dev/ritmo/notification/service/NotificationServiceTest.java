package br.com.pietroalves.dev.ritmo.notification.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import br.com.pietroalves.dev.ritmo.common.ResourceNotFoundException;
import br.com.pietroalves.dev.ritmo.notification.dto.NotificationsResponse;
import br.com.pietroalves.dev.ritmo.notification.model.Notice;
import br.com.pietroalves.dev.ritmo.notification.model.NoticeAction;
import br.com.pietroalves.dev.ritmo.notification.model.NoticeType;
import br.com.pietroalves.dev.ritmo.notification.model.NotificationPreferences;
import br.com.pietroalves.dev.ritmo.notification.model.NotificationState;
import br.com.pietroalves.dev.ritmo.notification.repository.NotificationStateRepository;
import br.com.pietroalves.dev.ritmo.support.TestFixtures;
import br.com.pietroalves.dev.ritmo.user.service.UserZone;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.stream.IntStream;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.transaction.support.TransactionTemplate;

/** As regras da central: o que some, o que conta e o que pode ser marcado. */
class NotificationServiceTest {

    private final UUID userId = UUID.randomUUID();
    private final NotificationStateRepository states = mock(NotificationStateRepository.class);
    private final NotificationPreferenceService preferences = mock(NotificationPreferenceService.class);
    private final UserZone zones = mock(UserZone.class);
    private final NoticeSource source = mock(NoticeSource.class);
    private NotificationService service;

    @BeforeEach
    void setUp() {
        when(zones.of(userId)).thenReturn(ZoneId.of("America/Sao_Paulo"));
        when(preferences.current(userId)).thenReturn(new NotificationPreferences(userId));
        when(source.types()).thenReturn(Set.of(NoticeType.TASK));
        // 02:00 UTC do dia 12: em São Paulo ainda é dia 11.
        service = new NotificationService(
                List.of(source), states, preferences, zones,
                TestFixtures.clockAt(Instant.parse("2026-12-12T02:00:00Z")), mock(TransactionTemplate.class));
    }

    private static Notice notice(int index) {
        LocalDate day = LocalDate.of(2026, 12, 11);
        return new Notice(NoticeType.TASK, "id" + index, day.toString(), "Tarefa " + index, day, null, false);
    }

    @Test
    void hidesDismissedNoticesAndCountsOnlyUnread() {
        when(source.find(any())).thenReturn(List.of(notice(1), notice(2), notice(3)));
        when(states.findByUserId(userId)).thenReturn(List.of(
                new NotificationState(userId, notice(1).key(), true, Instant.EPOCH),
                new NotificationState(userId, notice(2).key(), false, Instant.EPOCH)));

        NotificationsResponse response = service.list(userId);

        assertThat(response.today()).isEqualTo(LocalDate.of(2026, 12, 11));
        assertThat(response.items()).extracting(item -> item.title()).containsExactly("Tarefa 2", "Tarefa 3");
        assertThat(response.unread()).isEqualTo(1);
        assertThat(response.truncated()).isFalse();
    }

    @Test
    void limitsEachType() {
        when(source.find(any()))
                .thenReturn(IntStream.range(0, 25).mapToObj(NotificationServiceTest::notice).toList());

        NotificationsResponse response = service.list(userId);

        assertThat(response.items()).hasSize(NotificationService.MAX_PER_TYPE);
        assertThat(response.truncated()).isTrue();
    }

    @Test
    void doesNotEvenAskASourceThatIsTurnedOff() {
        NotificationPreferences off = new NotificationPreferences(userId);
        off.change(false, true, true, true, true, true, true, off.getDayStart());
        when(preferences.current(userId)).thenReturn(off);

        assertThat(service.list(userId).items()).isEmpty();
        verify(source, never()).find(any());
    }

    @Test
    void refusesToMarkANoticeThatIsNotTheirs() {
        when(source.find(any())).thenReturn(List.of(notice(1)));

        assertThatThrownBy(() -> service.mark(userId, "task:alheio:2026-12-11", NoticeAction.DISMISSED))
                .isInstanceOf(ResourceNotFoundException.class);
    }
}
