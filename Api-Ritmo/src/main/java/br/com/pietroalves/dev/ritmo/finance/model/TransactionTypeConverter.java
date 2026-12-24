package br.com.pietroalves.dev.ritmo.finance.model;

import br.com.pietroalves.dev.ritmo.common.DbEnumConverter;
import jakarta.persistence.Converter;

/** Grava {@link TransactionType} como texto. */
@Converter(autoApply = true)
public class TransactionTypeConverter extends DbEnumConverter<TransactionType> {

    public TransactionTypeConverter() {
        super(TransactionType.class);
    }
}
