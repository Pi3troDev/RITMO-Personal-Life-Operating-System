package br.com.pietroalves.dev.ritmo.dream.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import br.com.pietroalves.dev.ritmo.dream.dto.DreamRequest;
import br.com.pietroalves.dev.ritmo.dream.dto.DreamResponse;
import br.com.pietroalves.dev.ritmo.dream.model.Dream;
import br.com.pietroalves.dev.ritmo.dream.repository.DreamImageStore;
import br.com.pietroalves.dev.ritmo.dream.repository.DreamRepository;
import br.com.pietroalves.dev.ritmo.goal.repository.GoalRepository;
import br.com.pietroalves.dev.ritmo.goal.service.GoalService;
import br.com.pietroalves.dev.ritmo.support.TestFixtures;
import br.com.pietroalves.dev.ritmo.user.service.UserZone;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;

/** O sonho do dia depende do relógio e do fuso, que aqui são controlados. */
class DreamServiceTest {

    private final UUID user = UUID.randomUUID();
    private final DreamRepository dreams = mock(DreamRepository.class);
    private final UserZone zones = mock(UserZone.class);

    private DreamService at(String instant) {
        return new DreamService(
                dreams,
                mock(DreamImageStore.class),
                mock(GoalRepository.class),
                mock(GoalService.class),
                zones,
                TestFixtures.clockAt(Instant.parse(instant)));
    }

    private Dream dream(String title) {
        Dream dream = new Dream(user);
        dream.change(new DreamRequest(title, null, null, null, null, null), TestFixtures.NOW);
        return dream;
    }

    private String titleOf(DreamService service, LocalDate date) {
        return service.today(user, date).map(DreamResponse::title).orElse(null);
    }

    @Test
    void takesTurnsFromOneDayToTheNext() {
        List<Dream> pending = List.of(dream("Um"), dream("Dois"), dream("Três"));
        when(dreams.findByUserIdAndAchievedAtIsNullOrderByCreatedAtAscIdAsc(user)).thenReturn(pending);
        DreamService service = at("2026-12-11T12:00:00Z");
        LocalDate day = LocalDate.of(2027, 1, 1);

        String first = titleOf(service, day);
        String second = titleOf(service, day.plusDays(1));
        String third = titleOf(service, day.plusDays(2));

        assertThat(List.of(first, second, third)).containsExactlyInAnyOrder("Um", "Dois", "Três");
        assertThat(titleOf(service, day)).isEqualTo(first);
        assertThat(titleOf(service, day.plusDays(3))).isEqualTo(first);
        // Datas antes de 1970 também valem.
        assertThat(titleOf(service, LocalDate.of(1960, 5, 1))).isNotNull();
    }

    @Test
    void todayFollowsTheUsersTimezone() {
        when(dreams.findByUserIdAndAchievedAtIsNullOrderByCreatedAtAscIdAsc(user))
                .thenReturn(List.of(dream("Um"), dream("Dois")));
        when(zones.of(user)).thenReturn(ZoneId.of("America/Sao_Paulo"));
        // 01:00 UTC do dia 12 ainda é dia 11 em São Paulo.
        DreamService service = at("2026-12-12T01:00:00Z");

        assertThat(titleOf(service, null)).isEqualTo(titleOf(service, LocalDate.of(2026, 12, 11)));
        assertThat(titleOf(service, null)).isNotEqualTo(titleOf(service, LocalDate.of(2026, 12, 12)));
    }

    @Test
    void thereIsNoDreamOfTheDayWhenNothingIsPending() {
        assertThat(at("2026-12-11T12:00:00Z").today(user, LocalDate.of(2026, 12, 11))).isEmpty();
    }
}
