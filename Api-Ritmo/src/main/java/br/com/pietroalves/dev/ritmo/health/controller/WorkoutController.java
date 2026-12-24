package br.com.pietroalves.dev.ritmo.health.controller;

import br.com.pietroalves.dev.ritmo.health.dto.PlanDayRequest;
import br.com.pietroalves.dev.ritmo.health.dto.PlanDayResponse;
import br.com.pietroalves.dev.ritmo.health.dto.WorkoutRequest;
import br.com.pietroalves.dev.ritmo.health.dto.WorkoutResponse;
import br.com.pietroalves.dev.ritmo.health.service.WorkoutService;
import br.com.pietroalves.dev.ritmo.security.AuthenticatedUser;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** O plano de treino da semana e os treinos e caminhadas feitos. */
@RestController
@RequestMapping("/api/v1/health")
@Tag(name = "Saúde: treinos", description = "Plano por dia da semana e registro; só o dono vê")
public class WorkoutController {

    private final WorkoutService service;

    public WorkoutController(WorkoutService service) {
        this.service = service;
    }

    @GetMapping("/plan")
    @Operation(summary = "O plano da semana (só os dias preenchidos)")
    public List<PlanDayResponse> plan(@AuthenticationPrincipal AuthenticatedUser user) {
        return service.plan(user.id());
    }

    @PutMapping("/plan/{weekday}")
    @Operation(summary = "Define o treino de um dia (1 = segunda ... 7 = domingo)")
    public PlanDayResponse savePlanDay(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable int weekday,
            @Valid @RequestBody PlanDayRequest request) {
        return service.savePlanDay(user.id(), weekday, request);
    }

    @DeleteMapping("/plan/{weekday}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Deixa o dia sem treino planejado")
    public void deletePlanDay(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable int weekday) {
        service.deletePlanDay(user.id(), weekday);
    }

    @PostMapping("/workouts")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Registra um treino ou caminhada")
    public WorkoutResponse create(
            @AuthenticationPrincipal AuthenticatedUser user, @Valid @RequestBody WorkoutRequest request) {
        return service.create(user.id(), request);
    }

    @PutMapping("/workouts/{id}")
    @Operation(summary = "Corrige um registro")
    public WorkoutResponse update(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID id,
            @Valid @RequestBody WorkoutRequest request) {
        return service.update(user.id(), id, request);
    }

    @DeleteMapping("/workouts/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Apaga um registro")
    public void delete(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable UUID id) {
        service.delete(user.id(), id);
    }
}
