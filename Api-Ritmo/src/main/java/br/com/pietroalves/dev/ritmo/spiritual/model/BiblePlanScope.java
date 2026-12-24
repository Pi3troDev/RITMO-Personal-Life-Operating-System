package br.com.pietroalves.dev.ritmo.spiritual.model;

import br.com.pietroalves.dev.ritmo.common.DbEnum;
import com.fasterxml.jackson.annotation.JsonValue;

/** O que a meta de leitura abrange. */
public enum BiblePlanScope implements DbEnum {
    BIBLE("bible"),
    OLD_TESTAMENT("old_testament"),
    NEW_TESTAMENT("new_testament");

    private final String value;

    BiblePlanScope(String value) {
        this.value = value;
    }

    @Override
    @JsonValue
    public String value() {
        return value;
    }
}
