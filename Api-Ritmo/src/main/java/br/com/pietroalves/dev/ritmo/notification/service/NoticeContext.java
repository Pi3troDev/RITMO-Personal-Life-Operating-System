package br.com.pietroalves.dev.ritmo.notification.service;

import br.com.pietroalves.dev.ritmo.notification.model.NotificationPreferences;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.UUID;

/**
 * O que toda fonte de avisos precisa saber sobre o pedido.
 *
 * @param today o dia de hoje no fuso da pessoa
 */
public record NoticeContext(
        UUID userId, ZoneId zone, LocalDate today, Instant now, NotificationPreferences preferences) {

    /** Se já passou do horário em que a pessoa quer ver os lembretes do dia. */
    public boolean dayStarted() {
        return !now.atZone(zone).toLocalTime().isBefore(preferences.getDayStart());
    }
}
