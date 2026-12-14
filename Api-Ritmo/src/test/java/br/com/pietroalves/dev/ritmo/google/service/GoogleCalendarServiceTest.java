package br.com.pietroalves.dev.ritmo.google.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import br.com.pietroalves.dev.ritmo.google.GoogleTestSupport;
import br.com.pietroalves.dev.ritmo.google.client.GoogleApi;
import br.com.pietroalves.dev.ritmo.google.config.GoogleProperties;
import br.com.pietroalves.dev.ritmo.google.dto.GoogleEvent;
import br.com.pietroalves.dev.ritmo.google.exception.GoogleApiException;
import java.time.Instant;
import java.time.ZoneId;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class GoogleCalendarServiceTest {

    private static final Instant FROM = Instant.parse("2026-12-07T03:00:00Z");
    private static final Instant TO = Instant.parse("2026-12-14T03:00:00Z");
    private static final ZoneId ZONE = ZoneId.of("America/Sao_Paulo");

    private final GoogleConnectionService connection = mock(GoogleConnectionService.class);
    private final GoogleApi api = mock(GoogleApi.class);
    private final UUID userId = UUID.randomUUID();
    private final GoogleEvent event =
            new GoogleEvent("g1", "Dentista", FROM, FROM.plusSeconds(3600), false, null);

    private GoogleCalendarService service(GoogleProperties properties) {
        return new GoogleCalendarService(properties, connection, api);
    }

    @Test
    void returnsTheEventsOfAConnectedUser() {
        when(connection.accessTokenFor(userId)).thenReturn(Optional.of("token"));
        when(api.listEvents("token", FROM, TO, ZONE)).thenReturn(List.of(event));

        GoogleCalendarService service = service(GoogleTestSupport.configured());
        assertThat(service.eventsBetween(userId, FROM, TO, ZONE)).containsExactly(event);
    }

    @Test
    void doesNothingWhenTheIntegrationIsNotConfigured() {
        assertThat(service(GoogleTestSupport.notConfigured()).eventsBetween(userId, FROM, TO, ZONE)).isEmpty();

        verify(connection, never()).accessTokenFor(any());
    }

    @Test
    void aUserWhoDidNotConnectGetsNothing() {
        when(connection.accessTokenFor(userId)).thenReturn(Optional.empty());

        assertThat(service(GoogleTestSupport.configured()).eventsBetween(userId, FROM, TO, ZONE)).isEmpty();
        verify(api, never()).listEvents(any(), any(), any(), any());
    }

    @Test
    void whenGoogleFailsTheAgendaKeepsWorking() {
        when(connection.accessTokenFor(userId)).thenReturn(Optional.of("token"));
        when(api.listEvents(any(), any(), any(), any())).thenThrow(new GoogleApiException("fora do ar"));

        assertThat(service(GoogleTestSupport.configured()).eventsBetween(userId, FROM, TO, ZONE)).isEmpty();
    }

    @Test
    void evenAnUnexpectedErrorDoesNotBreakTheAgenda() {
        when(connection.accessTokenFor(userId)).thenThrow(new IllegalStateException("inesperado"));

        assertThat(service(GoogleTestSupport.configured()).eventsBetween(userId, FROM, TO, ZONE)).isEmpty();
    }
}
