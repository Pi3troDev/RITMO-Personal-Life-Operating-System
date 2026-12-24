package br.com.pietroalves.dev.ritmo.health.service;

import br.com.pietroalves.dev.ritmo.common.InvalidRequestException;
import br.com.pietroalves.dev.ritmo.user.service.UserZone;
import java.time.Clock;
import java.time.LocalDate;
import java.util.UUID;
import org.springframework.stereotype.Component;

/** O "hoje" do usuário e as datas em que ele pode registrar algo. */
@Component
public class HealthCalendar {

    /** Até quantos dias atrás dá para registrar ou corrigir. */
    static final int PAST_DAYS = 365;

    private final UserZone zones;
    private final Clock clock;

    public HealthCalendar(UserZone zones, Clock clock) {
        this.zones = zones;
        this.clock = clock;
    }

    public LocalDate today(UUID userId) {
        return LocalDate.now(clock.withZone(zones.of(userId)));
    }

    /** A data pedida, ou hoje quando nula. Recusa o futuro e o que passou de um ano. */
    public LocalDate resolve(UUID userId, LocalDate date) {
        LocalDate today = today(userId);
        if (date == null) {
            return today;
        }
        if (date.isAfter(today) || date.isBefore(today.minusDays(PAST_DAYS))) {
            throw new InvalidRequestException("A data precisa estar entre um ano atrás e hoje.");
        }
        return date;
    }
}
