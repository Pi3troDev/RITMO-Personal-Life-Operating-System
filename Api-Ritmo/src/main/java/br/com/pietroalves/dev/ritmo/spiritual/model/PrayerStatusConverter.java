package br.com.pietroalves.dev.ritmo.spiritual.model;

import br.com.pietroalves.dev.ritmo.common.DbEnumConverter;
import jakarta.persistence.Converter;

/** Grava {@link PrayerStatus} como texto. */
@Converter(autoApply = true)
public class PrayerStatusConverter extends DbEnumConverter<PrayerStatus> {

    public PrayerStatusConverter() {
        super(PrayerStatus.class);
    }
}
