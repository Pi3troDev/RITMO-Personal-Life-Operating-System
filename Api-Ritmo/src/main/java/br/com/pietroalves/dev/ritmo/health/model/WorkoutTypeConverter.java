package br.com.pietroalves.dev.ritmo.health.model;

import br.com.pietroalves.dev.ritmo.common.DbEnumConverter;
import jakarta.persistence.Converter;

/** Grava {@link WorkoutType} como texto. */
@Converter(autoApply = true)
public class WorkoutTypeConverter extends DbEnumConverter<WorkoutType> {

    public WorkoutTypeConverter() {
        super(WorkoutType.class);
    }
}
