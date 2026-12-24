package br.com.pietroalves.dev.ritmo.health.service;

import br.com.pietroalves.dev.ritmo.common.ConflictException;
import br.com.pietroalves.dev.ritmo.common.ResourceNotFoundException;
import br.com.pietroalves.dev.ritmo.health.dto.MealRequest;
import br.com.pietroalves.dev.ritmo.health.dto.MealResponse;
import br.com.pietroalves.dev.ritmo.health.model.Meal;
import br.com.pietroalves.dev.ritmo.health.repository.MealRepository;
import java.time.LocalDate;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** As refeições anotadas. O que é de outra pessoa responde como inexistente. */
@Service
public class MealService {

    static final int MAX_PER_DAY = 20;

    private final MealRepository meals;
    private final HealthCalendar calendar;

    public MealService(MealRepository meals, HealthCalendar calendar) {
        this.meals = meals;
        this.calendar = calendar;
    }

    @Transactional
    public MealResponse create(UUID userId, MealRequest request) {
        LocalDate date = calendar.resolve(userId, request.date());
        requireRoom(userId, date);
        Meal meal = new Meal(userId);
        meal.change(date, request.kind(), request.description());
        return MealResponse.from(meals.save(meal));
    }

    /** Substitui a anotação. Sem data, mantém a que já tinha. */
    @Transactional
    public MealResponse update(UUID userId, UUID id, MealRequest request) {
        Meal meal = require(userId, id);
        LocalDate date = meal.getEatenOn();
        if (request.date() != null && !request.date().equals(date)) {
            date = calendar.resolve(userId, request.date());
            requireRoom(userId, date);
        }
        meal.change(date, request.kind(), request.description());
        return MealResponse.from(meal);
    }

    @Transactional
    public void delete(UUID userId, UUID id) {
        meals.delete(require(userId, id));
    }

    private Meal require(UUID userId, UUID id) {
        return meals.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Refeição não encontrada."));
    }

    private void requireRoom(UUID userId, LocalDate date) {
        if (meals.countByUserIdAndEatenOn(userId, date) >= MAX_PER_DAY) {
            throw new ConflictException("Limite de " + MAX_PER_DAY + " refeições no mesmo dia.");
        }
    }
}
