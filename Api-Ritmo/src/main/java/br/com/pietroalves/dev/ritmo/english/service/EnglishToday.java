package br.com.pietroalves.dev.ritmo.english.service;

import br.com.pietroalves.dev.ritmo.common.InvalidRequestException;
import br.com.pietroalves.dev.ritmo.english.model.EnglishCalendar;
import br.com.pietroalves.dev.ritmo.user.service.UserZone;
import java.time.Clock;
import java.time.LocalDate;
import java.util.UUID;
import org.springframework.stereotype.Component;

/** "Hoje" do usuário: o dia muda à meia-noite do fuso escolhido nas preferências, não à do servidor. */
@Component
public class EnglishToday {

    private final UserZone zones;
    private final Clock clock;

    public EnglishToday(UserZone zones, Clock clock) {
        this.zones = zones;
        this.clock = clock;
    }

    /** O dia de hoje no fuso do usuário. */
    public LocalDate of(UUID userId) {
        return LocalDate.now(clock.withZone(zones.of(userId)));
    }

    /** Aceita só uma data razoável, de hoje para trás. */
    public void requireTodayOrBefore(UUID userId, LocalDate date) {
        EnglishCalendar.requireReasonable(date);
        if (date.isAfter(of(userId))) {
            throw new InvalidRequestException("Só é possível registrar de hoje para trás.");
        }
    }
}
