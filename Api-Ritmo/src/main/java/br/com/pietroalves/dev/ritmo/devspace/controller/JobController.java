package br.com.pietroalves.dev.ritmo.devspace.controller;

import br.com.pietroalves.dev.ritmo.devspace.dto.JobRequest;
import br.com.pietroalves.dev.ritmo.devspace.dto.JobResponse;
import br.com.pietroalves.dev.ritmo.devspace.service.JobApplicationService;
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

/** As vagas acompanhadas. */
@RestController
@RequestMapping("/api/v1/dev/jobs")
@Tag(name = "Dev Space: vagas", description = "As vagas acompanhadas.")
public class JobController {

    private final JobApplicationService service;

    public JobController(JobApplicationService service) {
        this.service = service;
    }

    @GetMapping
    @Operation(summary = "Lista as vagas")
    public List<JobResponse> list(@AuthenticationPrincipal AuthenticatedUser user) {
        return service.list(user.id());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Acrescenta uma vaga")
    public JobResponse create(
            @AuthenticationPrincipal AuthenticatedUser user, @Valid @RequestBody JobRequest request) {
        return service.create(user.id(), request);
    }

    @PutMapping("/{id}")
    @Operation(summary = "Edita uma vaga ou muda a etapa")
    public JobResponse update(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID id,
            @Valid @RequestBody JobRequest request) {
        return service.update(user.id(), id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Apaga uma vaga")
    public void delete(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable UUID id) {
        service.delete(user.id(), id);
    }
}
