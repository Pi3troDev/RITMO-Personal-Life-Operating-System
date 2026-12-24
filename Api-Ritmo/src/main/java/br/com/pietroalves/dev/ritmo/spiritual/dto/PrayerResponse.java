package br.com.pietroalves.dev.ritmo.spiritual.dto;

import br.com.pietroalves.dev.ritmo.spiritual.model.Prayer;
import br.com.pietroalves.dev.ritmo.spiritual.model.PrayerStatus;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

/** Um pedido de oração. */
public record PrayerResponse(
        UUID id,
        String title,
        String details,
        PrayerStatus status,
        String testimony,
        LocalDate answeredOn,
        Instant createdAt) {

    public static PrayerResponse from(Prayer prayer) {
        return new PrayerResponse(
                prayer.getId(),
                prayer.getTitle(),
                prayer.getDetails(),
                prayer.getStatus(),
                prayer.getTestimony(),
                prayer.getAnsweredOn(),
                prayer.getCreatedAt());
    }
}
