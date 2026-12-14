package br.com.pietroalves.dev.ritmo.habit.model;

import br.com.pietroalves.dev.ritmo.common.DbEnumConverter;
import jakarta.persistence.Converter;

/** Grava {@link CheckinStatus} como texto. */
@Converter(autoApply = true)
public class CheckinStatusConverter extends DbEnumConverter<CheckinStatus> {

    public CheckinStatusConverter() {
        super(CheckinStatus.class);
    }
}
