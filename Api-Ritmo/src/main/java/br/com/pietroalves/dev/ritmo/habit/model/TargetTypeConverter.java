package br.com.pietroalves.dev.ritmo.habit.model;

import br.com.pietroalves.dev.ritmo.common.DbEnumConverter;
import jakarta.persistence.Converter;

/** Grava {@link TargetType} como texto. */
@Converter(autoApply = true)
public class TargetTypeConverter extends DbEnumConverter<TargetType> {

    public TargetTypeConverter() {
        super(TargetType.class);
    }
}
