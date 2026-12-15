package br.com.pietroalves.dev.ritmo.english.model;

import br.com.pietroalves.dev.ritmo.common.DbEnum;
import com.fasterxml.jackson.annotation.JsonValue;

/** A habilidade treinada numa prática. */
public enum PracticeSkill implements DbEnum {
    LISTENING("listening"),
    READING("reading"),
    SPEAKING("speaking"),
    WRITING("writing");

    private final String value;

    PracticeSkill(String value) {
        this.value = value;
    }

    @Override
    @JsonValue
    public String value() {
        return value;
    }
}
