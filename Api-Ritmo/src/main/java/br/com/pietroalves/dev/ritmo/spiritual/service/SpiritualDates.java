package br.com.pietroalves.dev.ritmo.spiritual.service;

import br.com.pietroalves.dev.ritmo.common.InvalidRequestException;
import br.com.pietroalves.dev.ritmo.user.service.UserZone;
import java.time.Clock;
import java.time.LocalDate;
import java.util.UUID;
import org.springframework.stereotype.Component;

/** "Hoje" no fuso da pessoa e as datas que um registro aceita. */
@Component
public class SpiritualDates {

    static final LocalDate FIRST_DAY = LocalDate.of(2000, 1, 1);

    private final UserZone zones;
    private final Clock clock;

    public SpiritualDates(UserZone zones, Clock clock) {
        this.zones = zones;
        this.clock = clock;
    }

    public LocalDate today(UUID userId) {
        return LocalDate.now(clock.withZone(zones.of(userId)));
    }

    /** A data informada (ou hoje, se nula); recusa o futuro e datas antes de 2000. */
    public LocalDate pastOrToday(UUID userId, LocalDate informed) {
        LocalDate today = today(userId);
        if (informed == null) {
            return today;
        }
        if (informed.isAfter(today) || informed.isBefore(FIRST_DAY)) {
            throw new InvalidRequestException("Use uma data entre 2000 e hoje.");
        }
        return informed;
    }
}
