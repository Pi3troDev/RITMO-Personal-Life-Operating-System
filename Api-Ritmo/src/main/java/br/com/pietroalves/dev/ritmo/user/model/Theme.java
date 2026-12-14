package br.com.pietroalves.dev.ritmo.user.model;

import br.com.pietroalves.dev.ritmo.common.DbEnum;
import com.fasterxml.jackson.annotation.JsonValue;

/** Tema da interface. No banco e no JSON é gravado em minúsculas. */
public enum Theme implements DbEnum {
    DARK("dark"),
    LIGHT("light"),
    SYSTEM("system");

    private final String value;

    Theme(String value) {
        this.value = value;
    }

    @Override
    @JsonValue
    public String value() {
        return value;
    }
}
