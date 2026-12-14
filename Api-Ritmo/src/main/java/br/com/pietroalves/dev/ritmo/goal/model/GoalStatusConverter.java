package br.com.pietroalves.dev.ritmo.goal.model;

import br.com.pietroalves.dev.ritmo.common.DbEnumConverter;
import jakarta.persistence.Converter;

/** Grava {@link GoalStatus} como texto. */
@Converter(autoApply = true)
public class GoalStatusConverter extends DbEnumConverter<GoalStatus> {

    public GoalStatusConverter() {
        super(GoalStatus.class);
    }
}
