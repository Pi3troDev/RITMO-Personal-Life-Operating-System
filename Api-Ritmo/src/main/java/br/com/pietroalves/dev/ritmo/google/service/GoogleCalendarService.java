package br.com.pietroalves.dev.ritmo.google.service;

import br.com.pietroalves.dev.ritmo.google.client.GoogleApi;
import br.com.pietroalves.dev.ritmo.google.config.GoogleProperties;
import br.com.pietroalves.dev.ritmo.google.dto.GoogleEvent;
import java.time.Instant;
import java.time.ZoneId;
import java.util.List;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

/**
 * Lê os eventos do Google Calendar do usuário. É "tolerante": se o Google estiver fora do ar ou o usuário
 * não tiver conectado, a agenda do RITMO continua funcionando, só sem os eventos do Google.
 */
@Service
public class GoogleCalendarService {

    private static final Logger LOG = LoggerFactory.getLogger(GoogleCalendarService.class);

    private final GoogleProperties properties;
    private final GoogleConnectionService connection;
    private final GoogleApi google;

    public GoogleCalendarService(GoogleProperties properties, GoogleConnectionService connection, GoogleApi google) {
        this.properties = properties;
        this.connection = connection;
        this.google = google;
    }

    /** Eventos do Google em um período; lista vazia se não conectado ou se algo falhar. */
    public List<GoogleEvent> eventsBetween(UUID userId, Instant from, Instant to, ZoneId zone) {
        if (!properties.configured()) {
            return List.of();
        }
        try {
            return connection.accessTokenFor(userId)
                    .map(token -> google.listEvents(token, from, to, zone))
                    .orElse(List.of());
        } catch (RuntimeException e) {
            LOG.warn("Agenda do Google indisponível: {}", e.getClass().getSimpleName());
            return List.of();
        }
    }
}
