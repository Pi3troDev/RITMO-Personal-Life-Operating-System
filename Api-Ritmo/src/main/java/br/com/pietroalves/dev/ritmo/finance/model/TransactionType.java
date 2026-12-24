package br.com.pietroalves.dev.ritmo.finance.model;

import br.com.pietroalves.dev.ritmo.common.DbEnum;
import br.com.pietroalves.dev.ritmo.common.InvalidRequestException;
import com.fasterxml.jackson.annotation.JsonValue;

/** O sentido do lançamento. Transferência entre contas próprias nunca é receita nem despesa. */
public enum TransactionType implements DbEnum {
    INCOME("income"),
    EXPENSE("expense"),
    TRANSFER("transfer");

    private final String value;

    TransactionType(String value) {
        this.value = value;
    }

    @Override
    @JsonValue
    public String value() {
        return value;
    }

    /** O tipo pelo texto usado na API (filtro da lista); nulo continua nulo. */
    public static TransactionType fromValue(String text) {
        if (text == null) {
            return null;
        }
        for (TransactionType type : values()) {
            if (type.value.equals(text)) {
                return type;
            }
        }
        throw new InvalidRequestException("Tipo de lançamento inválido.");
    }
}
