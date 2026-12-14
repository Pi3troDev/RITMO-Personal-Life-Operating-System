package br.com.pietroalves.dev.ritmo.habit.model;

import br.com.pietroalves.dev.ritmo.common.DbEnum;
import com.fasterxml.jackson.annotation.JsonValue;

/** Situação do hábito. */
public enum HabitStatus implements DbEnum {
    ACTIVE("active"),
    PAUSED("paused"),
    ARCHIVED("archived");

    private final String value;

    HabitStatus(String value) {
        this.value = value;
    }

    @Override
    @JsonValue
    public String value() {
        return value;
    }
}
