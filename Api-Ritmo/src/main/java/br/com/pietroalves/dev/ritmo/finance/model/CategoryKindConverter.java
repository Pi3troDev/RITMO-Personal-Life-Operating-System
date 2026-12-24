package br.com.pietroalves.dev.ritmo.finance.model;

import br.com.pietroalves.dev.ritmo.common.DbEnumConverter;
import jakarta.persistence.Converter;

/** Grava {@link CategoryKind} como texto. */
@Converter(autoApply = true)
public class CategoryKindConverter extends DbEnumConverter<CategoryKind> {

    public CategoryKindConverter() {
        super(CategoryKind.class);
    }
}
