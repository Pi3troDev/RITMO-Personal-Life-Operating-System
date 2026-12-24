package br.com.pietroalves.dev.ritmo.spiritual.model;

import br.com.pietroalves.dev.ritmo.common.DbEnumConverter;
import jakarta.persistence.Converter;

/** Grava {@link BiblePlanScope} como texto. */
@Converter(autoApply = true)
public class BiblePlanScopeConverter extends DbEnumConverter<BiblePlanScope> {

    public BiblePlanScopeConverter() {
        super(BiblePlanScope.class);
    }
}
