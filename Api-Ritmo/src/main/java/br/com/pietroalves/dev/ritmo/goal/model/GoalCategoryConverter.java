package br.com.pietroalves.dev.ritmo.goal.model;

import br.com.pietroalves.dev.ritmo.common.DbEnumConverter;
import jakarta.persistence.Converter;

/** Grava {@link GoalCategory} como texto. */
@Converter(autoApply = true)
public class GoalCategoryConverter extends DbEnumConverter<GoalCategory> {

    public GoalCategoryConverter() {
        super(GoalCategory.class);
    }
}
