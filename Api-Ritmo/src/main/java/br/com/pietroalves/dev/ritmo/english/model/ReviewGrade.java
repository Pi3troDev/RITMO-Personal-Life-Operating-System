package br.com.pietroalves.dev.ritmo.english.model;

import com.fasterxml.jackson.annotation.JsonValue;

/** Como o usuário avaliou a lembrança do cartão. Só existe no JSON: o banco guarda o resultado. */
public enum ReviewGrade {
    AGAIN("again"),
    HARD("hard"),
    GOOD("good"),
    EASY("easy");

    private final String value;

    ReviewGrade(String value) {
        this.value = value;
    }

    /** O texto usado no JSON. */
    @JsonValue
    public String value() {
        return value;
    }
}
