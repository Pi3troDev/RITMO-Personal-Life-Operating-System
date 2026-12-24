package br.com.pietroalves.dev.ritmo.finance.model;

import br.com.pietroalves.dev.ritmo.common.DbEnumConverter;
import jakarta.persistence.Converter;

/** Grava {@link AccountKind} como texto. */
@Converter(autoApply = true)
public class AccountKindConverter extends DbEnumConverter<AccountKind> {

    public AccountKindConverter() {
        super(AccountKind.class);
    }
}
