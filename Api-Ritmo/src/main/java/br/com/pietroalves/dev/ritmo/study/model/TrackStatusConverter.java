package br.com.pietroalves.dev.ritmo.study.model;

import br.com.pietroalves.dev.ritmo.common.DbEnumConverter;
import jakarta.persistence.Converter;

/** Grava {@link TrackStatus} como texto. */
@Converter(autoApply = true)
public class TrackStatusConverter extends DbEnumConverter<TrackStatus> {

    public TrackStatusConverter() {
        super(TrackStatus.class);
    }
}
