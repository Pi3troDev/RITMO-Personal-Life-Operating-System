package br.com.pietroalves.dev.ritmo.goal.model;

import br.com.pietroalves.dev.ritmo.common.DbEnum;
import com.fasterxml.jackson.annotation.JsonValue;

/** Área da vida do objetivo. */
public enum GoalCategory implements DbEnum {
    FINANCIAL("financial"),
    PROFESSIONAL("professional"),
    ACADEMIC("academic"),
    INTELLECTUAL("intellectual"),
    HEALTH("health"),
    SPIRITUAL("spiritual"),
    PERSONAL("personal"),
    RELATIONSHIPS("relationships");

    private final String value;

    GoalCategory(String value) {
        this.value = value;
    }

    @Override
    @JsonValue
    public String value() {
        return value;
    }
}
