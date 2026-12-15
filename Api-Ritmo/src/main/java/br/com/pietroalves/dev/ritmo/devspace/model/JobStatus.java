package br.com.pietroalves.dev.ritmo.devspace.model;

import br.com.pietroalves.dev.ritmo.common.DbEnum;
import com.fasterxml.jackson.annotation.JsonValue;

/** Em que etapa está uma vaga. */
public enum JobStatus implements DbEnum {
    WISHLIST("wishlist"),
    APPLIED("applied"),
    INTERVIEW("interview"),
    OFFER("offer"),
    REJECTED("rejected");

    private final String value;

    JobStatus(String value) {
        this.value = value;
    }

    @Override
    @JsonValue
    public String value() {
        return value;
    }
}
