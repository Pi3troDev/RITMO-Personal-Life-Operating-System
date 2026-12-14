package br.com.pietroalves.dev.ritmo.goal.model;

import br.com.pietroalves.dev.ritmo.common.DbEnum;
import com.fasterxml.jackson.annotation.JsonValue;

/** De onde sai o progresso: informado, pelos marcos ou por um número. */
public enum ProgressMode implements DbEnum {
    MANUAL("manual"),
    MILESTONES("milestones"),
    METRIC("metric");

    private final String value;

    ProgressMode(String value) {
        this.value = value;
    }

    @Override
    @JsonValue
    public String value() {
        return value;
    }
}
