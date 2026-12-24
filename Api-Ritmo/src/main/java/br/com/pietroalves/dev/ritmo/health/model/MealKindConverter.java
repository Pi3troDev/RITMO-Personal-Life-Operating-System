package br.com.pietroalves.dev.ritmo.health.model;

import br.com.pietroalves.dev.ritmo.common.DbEnumConverter;
import jakarta.persistence.Converter;

/** Grava {@link MealKind} como texto. */
@Converter(autoApply = true)
public class MealKindConverter extends DbEnumConverter<MealKind> {

    public MealKindConverter() {
        super(MealKind.class);
    }
}
