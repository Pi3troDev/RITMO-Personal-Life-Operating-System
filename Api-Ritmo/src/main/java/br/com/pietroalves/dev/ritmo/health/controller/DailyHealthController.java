package br.com.pietroalves.dev.ritmo.health.controller;

import br.com.pietroalves.dev.ritmo.health.dto.GoalsRequest;
import br.com.pietroalves.dev.ritmo.health.dto.GoalsResponse;
import br.com.pietroalves.dev.ritmo.health.dto.MealRequest;
import br.com.pietroalves.dev.ritmo.health.dto.MealResponse;
import br.com.pietroalves.dev.ritmo.health.dto.SleepRequest;
import br.com.pietroalves.dev.ritmo.health.dto.SleepResponse;
import br.com.pietroalves.dev.ritmo.health.dto.WaterRequest;
import br.com.pietroalves.dev.ritmo.health.dto.WaterResponse;
import br.com.pietroalves.dev.ritmo.health.service.HealthGoalService;
import br.com.pietroalves.dev.ritmo.health.service.MealService;
import br.com.pietroalves.dev.ritmo.health.service.SleepService;
import br.com.pietroalves.dev.ritmo.health.service.WaterService;
import br.com.pietroalves.dev.ritmo.security.AuthenticatedUser;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.time.LocalDate;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Água, sono, refeições e metas. */
@RestController
@RequestMapping("/api/v1/health")
@Tag(name = "Saúde: dia a dia", description = "Água, sono, refeições e metas; só o dono vê")
public class DailyHealthController {

    private final WaterService water;
    private final SleepService sleep;
    private final MealService meals;
    private final HealthGoalService goals;

    public DailyHealthController(
            WaterService water, SleepService sleep, MealService meals, HealthGoalService goals) {
        this.water = water;
        this.sleep = sleep;
        this.meals = meals;
        this.goals = goals;
    }

    @PostMapping("/water")
    @Operation(summary = "Soma (ou tira, se negativo) água do dia")
    public WaterResponse addWater(
            @AuthenticationPrincipal AuthenticatedUser user, @Valid @RequestBody WaterRequest request) {
        return water.add(user.id(), request);
    }

    @PutMapping("/sleep/{date}")
    @Operation(summary = "Anota ou corrige a noite que terminou na data")
    public SleepResponse saveSleep(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable LocalDate date,
            @Valid @RequestBody SleepRequest request) {
        return sleep.save(user.id(), date, request);
    }

    @DeleteMapping("/sleep/{date}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Apaga a noite")
    public void deleteSleep(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable LocalDate date) {
        sleep.delete(user.id(), date);
    }

    @PostMapping("/meals")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Anota uma refeição")
    public MealResponse createMeal(
            @AuthenticationPrincipal AuthenticatedUser user, @Valid @RequestBody MealRequest request) {
        return meals.create(user.id(), request);
    }

    @PutMapping("/meals/{id}")
    @Operation(summary = "Corrige uma refeição")
    public MealResponse updateMeal(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID id,
            @Valid @RequestBody MealRequest request) {
        return meals.update(user.id(), id, request);
    }

    @DeleteMapping("/meals/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Apaga uma refeição")
    public void deleteMeal(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable UUID id) {
        meals.delete(user.id(), id);
    }

    @PutMapping("/goals")
    @Operation(summary = "Define as metas pessoais; nulo tira a meta")
    public GoalsResponse saveGoals(
            @AuthenticationPrincipal AuthenticatedUser user, @Valid @RequestBody GoalsRequest request) {
        return goals.save(user.id(), request);
    }
}
