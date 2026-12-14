package br.com.pietroalves.dev.ritmo.day.model;

import br.com.pietroalves.dev.ritmo.common.DbEnum;
import com.fasterxml.jackson.annotation.JsonValue;

/** Como foi o dia. É um registro, não uma nota. */
public enum Mood implements DbEnum {
    GREAT("great"),
    GOOD("good"),
    NEUTRAL("neutral"),
    HARD("hard"),
    VERY_HARD("very_hard");

    private final String value;

    Mood(String value) {
        this.value = value;
    }

    @Override
    @JsonValue
    public String value() {
        return value;
    }
}
