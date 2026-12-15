package br.com.pietroalves.dev.ritmo.english.model;

import br.com.pietroalves.dev.ritmo.common.DbEnum;
import com.fasterxml.jackson.annotation.JsonValue;

/** Nível do quadro europeu (CEFR), de iniciante a proficiente. */
public enum EnglishLevel implements DbEnum {
    A1("a1"),
    A2("a2"),
    B1("b1"),
    B2("b2"),
    C1("c1"),
    C2("c2");

    private final String value;

    EnglishLevel(String value) {
        this.value = value;
    }

    @Override
    @JsonValue
    public String value() {
        return value;
    }
}
