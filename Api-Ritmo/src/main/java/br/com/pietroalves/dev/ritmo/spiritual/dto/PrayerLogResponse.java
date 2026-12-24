package br.com.pietroalves.dev.ritmo.spiritual.dto;

import br.com.pietroalves.dev.ritmo.spiritual.model.PrayerLog;
import java.time.LocalDate;
import java.util.UUID;

/** Um momento de oração registrado. */
public record PrayerLogResponse(UUID id, LocalDate date, Integer minutes, String note, UUID requestId) {

    public static PrayerLogResponse from(PrayerLog log) {
        return new PrayerLogResponse(
                log.getId(), log.getPrayedOn(), log.getMinutes(), log.getNote(), log.getRequestId());
    }
}
