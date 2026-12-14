package br.com.pietroalves.dev.ritmo.task.controller;

import br.com.pietroalves.dev.ritmo.common.PageResponse;
import br.com.pietroalves.dev.ritmo.security.AuthenticatedUser;
import br.com.pietroalves.dev.ritmo.task.dto.CreateTaskRequest;
import br.com.pietroalves.dev.ritmo.task.dto.MoveTaskRequest;
import br.com.pietroalves.dev.ritmo.task.dto.TaskResponse;
import br.com.pietroalves.dev.ritmo.task.dto.UpdateTaskRequest;
import br.com.pietroalves.dev.ritmo.task.model.StatusCategory;
import br.com.pietroalves.dev.ritmo.task.service.TaskService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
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
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** CRUD e movimentação das tarefas do usuário logado. */
@RestController
@RequestMapping("/api/v1/tasks")
@Tag(name = "Tarefas", description = "Tarefas e movimentação no Kanban")
public class TaskController {

    private final TaskService service;

    public TaskController(TaskService service) {
        this.service = service;
    }

    @GetMapping
    @Operation(summary = "Lista tarefas com filtros opcionais e paginação (máx. 100 por página)")
    public PageResponse<TaskResponse> list(
            @AuthenticationPrincipal AuthenticatedUser user,
            @RequestParam(required = false) StatusCategory status,
            @RequestParam(required = false) UUID areaId,
            @RequestParam(required = false) UUID projectId,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "50") @Min(1) @Max(100) int size) {
        return service.list(user.id(), status, areaId, projectId, page, size);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Busca uma tarefa")
    public TaskResponse get(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable UUID id) {
        return service.get(user.id(), id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Cria uma tarefa")
    public TaskResponse create(
            @AuthenticationPrincipal AuthenticatedUser user, @Valid @RequestBody CreateTaskRequest request) {
        return service.create(user.id(), request);
    }

    @PutMapping("/{id}")
    @Operation(summary = "Edita uma tarefa")
    public TaskResponse update(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID id,
            @Valid @RequestBody UpdateTaskRequest request) {
        return service.update(user.id(), id, request);
    }

    @PatchMapping("/{id}/move")
    @Operation(summary = "Move a tarefa para outra coluna/posição (muda o status)")
    public TaskResponse move(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID id,
            @Valid @RequestBody MoveTaskRequest request) {
        return service.move(user.id(), id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Apaga uma tarefa")
    public void delete(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable UUID id) {
        service.delete(user.id(), id);
    }
}
