package br.com.pietroalves.dev.ritmo.habit.model;

import br.com.pietroalves.dev.ritmo.common.DbEnumConverter;
import jakarta.persistence.Converter;

/** Grava {@link HabitStatus} como texto. */
@Converter(autoApply = true)
public class HabitStatusConverter extends DbEnumConverter<HabitStatus> {

    public HabitStatusConverter() {
        super(HabitStatus.class);
    }
}
