package br.com.pietroalves.dev.ritmo.english.model;

import br.com.pietroalves.dev.ritmo.common.DbEnum;
import com.fasterxml.jackson.annotation.JsonValue;

/** O tipo de um cartão de vocabulário. */
public enum CardKind implements DbEnum {
    WORD("word"),
    PHRASE("phrase"),
    PHRASAL_VERB("phrasal_verb"),
    EXPRESSION("expression");

    private final String value;

    CardKind(String value) {
        this.value = value;
    }

    @Override
    @JsonValue
    public String value() {
        return value;
    }
}
