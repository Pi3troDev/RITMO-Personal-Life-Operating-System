package br.com.pietroalves.dev.ritmo.spiritual.model;

import br.com.pietroalves.dev.ritmo.common.DbEnum;
import com.fasterxml.jackson.annotation.JsonValue;

/** Em que pé está um pedido de oração. */
public enum PrayerStatus implements DbEnum {
    ACTIVE("active"),
    ANSWERED("answered"),
    ARCHIVED("archived");

    private final String value;

    PrayerStatus(String value) {
        this.value = value;
    }

    @Override
    @JsonValue
    public String value() {
        return value;
    }
}
