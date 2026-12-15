package br.com.pietroalves.dev.ritmo.study.model;

import br.com.pietroalves.dev.ritmo.common.DbEnum;
import com.fasterxml.jackson.annotation.JsonValue;

/** Em que pé está um tópico. */
public enum TopicStatus implements DbEnum {
    PLANNED("planned"),
    STUDYING("studying"),
    DONE("done");

    private final String value;

    TopicStatus(String value) {
        this.value = value;
    }

    @Override
    @JsonValue
    public String value() {
        return value;
    }
}
