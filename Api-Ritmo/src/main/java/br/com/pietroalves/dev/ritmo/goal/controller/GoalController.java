package br.com.pietroalves.dev.ritmo.goal.controller;

import br.com.pietroalves.dev.ritmo.goal.dto.CreateMilestoneRequest;
import br.com.pietroalves.dev.ritmo.goal.dto.GoalRequest;
import br.com.pietroalves.dev.ritmo.goal.dto.GoalResponse;
import br.com.pietroalves.dev.ritmo.goal.dto.ProgressRequest;
import br.com.pietroalves.dev.ritmo.goal.dto.UpdateMilestoneRequest;
import br.com.pietroalves.dev.ritmo.goal.service.GoalService;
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
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Objetivos e seus marcos. */
@RestController
@RequestMapping("/api/v1/goals")
@Tag(name = "Objetivos", description = "Onde se quer chegar, e o próximo passo")
public class GoalController {

    private final GoalService service;

    public GoalController(GoalService service) {
        this.service = service;
    }

    @GetMapping
    @Operation(summary = "Lista os objetivos com marcos, hábitos e tarefas ligadas")
    public List<GoalResponse> list(@AuthenticationPrincipal AuthenticatedUser user) {
        return service.list(user.id());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Cria um objetivo")
    public GoalResponse create(
            @AuthenticationPrincipal AuthenticatedUser user, @Valid @RequestBody GoalRequest request) {
        return service.create(user.id(), request);
    }

    @PutMapping("/{id}")
    @Operation(summary = "Edita, pausa ou conclui um objetivo")
    public GoalResponse update(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID id,
            @Valid @RequestBody GoalRequest request) {
        return service.update(user.id(), id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Exclui o objetivo; hábitos e tarefas ficam")
    public void delete(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable UUID id) {
        service.delete(user.id(), id);
    }

    @PutMapping("/{id}/progress")
    @Operation(summary = "Atualiza o número atual ou a porcentagem informada")
    public GoalResponse advance(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID id,
            @Valid @RequestBody ProgressRequest request) {
        return service.advance(user.id(), id, request);
    }

    @PostMapping("/{id}/milestones")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Acrescenta um marco")
    public GoalResponse addMilestone(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID id,
            @Valid @RequestBody CreateMilestoneRequest request) {
        return service.addMilestone(user.id(), id, request);
    }

    @PatchMapping("/{id}/milestones/{milestoneId}")
    @Operation(summary = "Conclui, reabre ou renomeia um marco")
    public GoalResponse updateMilestone(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID id,
            @PathVariable UUID milestoneId,
            @Valid @RequestBody UpdateMilestoneRequest request) {
        return service.updateMilestone(user.id(), id, milestoneId, request);
    }

    @DeleteMapping("/{id}/milestones/{milestoneId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Apaga um marco")
    public void deleteMilestone(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID id,
            @PathVariable UUID milestoneId) {
        service.deleteMilestone(user.id(), id, milestoneId);
    }
}
