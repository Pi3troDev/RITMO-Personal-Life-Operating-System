package br.com.pietroalves.dev.ritmo.english.model;

import br.com.pietroalves.dev.ritmo.common.DbEnumConverter;
import jakarta.persistence.Converter;

/** Grava {@link CardKind} como texto. */
@Converter(autoApply = true)
public class CardKindConverter extends DbEnumConverter<CardKind> {

    public CardKindConverter() {
        super(CardKind.class);
    }
}
