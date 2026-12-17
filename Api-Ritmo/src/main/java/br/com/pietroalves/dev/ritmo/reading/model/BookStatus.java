package br.com.pietroalves.dev.ritmo.reading.model;

import br.com.pietroalves.dev.ritmo.common.DbEnum;
import com.fasterxml.jackson.annotation.JsonValue;

/** Em que pé está a leitura de um livro. */
public enum BookStatus implements DbEnum {
    WANT_TO_READ("want_to_read"),
    READING("reading"),
    PAUSED("paused"),
    FINISHED("finished");

    private final String value;

    BookStatus(String value) {
        this.value = value;
    }

    @Override
    @JsonValue
    public String value() {
        return value;
    }
}
