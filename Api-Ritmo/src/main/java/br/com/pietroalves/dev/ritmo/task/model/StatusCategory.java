package br.com.pietroalves.dev.ritmo.task.model;

import br.com.pietroalves.dev.ritmo.common.DbEnum;
import com.fasterxml.jackson.annotation.JsonValue;

/** Em que fase do fluxo a tarefa está. Cada coluna do quadro pertence a uma categoria. */
public enum StatusCategory implements DbEnum {
    BACKLOG("backlog"),
    TODO("todo"),
    IN_PROGRESS("in_progress"),
    IN_REVIEW("in_review"),
    DONE("done");

    private final String value;

    StatusCategory(String value) {
        this.value = value;
    }

    @Override
    @JsonValue
    public String value() {
        return value;
    }
}
