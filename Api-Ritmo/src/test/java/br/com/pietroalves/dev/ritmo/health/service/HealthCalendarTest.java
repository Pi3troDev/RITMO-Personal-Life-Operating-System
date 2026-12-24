package br.com.pietroalves.dev.ritmo.health.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import br.com.pietroalves.dev.ritmo.common.InvalidRequestException;
import br.com.pietroalves.dev.ritmo.user.service.UserZone;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class HealthCalendarTest {

    private final UUID user = UUID.randomUUID();
    private final UserZone zones = mock(UserZone.class);
    /** 01:30 em UTC do dia 16: em São Paulo ainda é dia 15. */
    private final HealthCalendar calendar =
            new HealthCalendar(zones, Clock.fixed(Instant.parse("2026-12-16T01:30:00Z"), ZoneOffset.UTC));

    private final LocalDate today = LocalDate.of(2026, 12, 15);

    HealthCalendarTest() {
        when(zones.of(user)).thenReturn(ZoneId.of("America/Sao_Paulo"));
    }

    @Test
    void todayFollowsTheUserZone() {
        assertThat(calendar.today(user)).isEqualTo(today);
        assertThat(calendar.resolve(user, null)).isEqualTo(today);
    }

    @Test
    void acceptsOnlyTheLastYearUntilToday() {
        assertThat(calendar.resolve(user, today.minusDays(365))).isEqualTo(today.minusDays(365));
        assertThatThrownBy(() -> calendar.resolve(user, today.plusDays(1)))
                .isInstanceOf(InvalidRequestException.class);
        assertThatThrownBy(() -> calendar.resolve(user, today.minusDays(366)))
                .isInstanceOf(InvalidRequestException.class);
    }
}
