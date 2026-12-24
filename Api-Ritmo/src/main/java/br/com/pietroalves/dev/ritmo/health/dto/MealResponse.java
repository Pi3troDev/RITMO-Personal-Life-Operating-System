package br.com.pietroalves.dev.ritmo.health.dto;

import br.com.pietroalves.dev.ritmo.health.model.Meal;
import br.com.pietroalves.dev.ritmo.health.model.MealKind;
import java.time.LocalDate;
import java.util.UUID;

/** Uma refeição anotada. */
public record MealResponse(UUID id, LocalDate date, MealKind kind, String description) {

    public static MealResponse from(Meal meal) {
        return new MealResponse(meal.getId(), meal.getEatenOn(), meal.getKind(), meal.getDescription());
    }
}
