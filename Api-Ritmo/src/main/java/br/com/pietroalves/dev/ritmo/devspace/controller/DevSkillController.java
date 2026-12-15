package br.com.pietroalves.dev.ritmo.devspace.controller;

import br.com.pietroalves.dev.ritmo.devspace.dto.DevSkillRequest;
import br.com.pietroalves.dev.ritmo.devspace.dto.DevSkillResponse;
import br.com.pietroalves.dev.ritmo.devspace.service.DevSkillService;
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

/** O mapa de habilidades. */
@RestController
@RequestMapping("/api/v1/dev/skills")
@Tag(name = "Dev Space: habilidades", description = "O mapa de habilidades.")
public class DevSkillController {

    private final DevSkillService service;

    public DevSkillController(DevSkillService service) {
        this.service = service;
    }

    @GetMapping
    @Operation(summary = "Lista o que o usuário marcou ou criou")
    public List<DevSkillResponse> list(@AuthenticationPrincipal AuthenticatedUser user) {
        return service.list(user.id());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Marca ou cria uma habilidade")
    public DevSkillResponse create(
            @AuthenticationPrincipal AuthenticatedUser user, @Valid @RequestBody DevSkillRequest request) {
        return service.create(user.id(), request);
    }

    @PutMapping("/{id}")
    @Operation(summary = "Edita uma habilidade")
    public DevSkillResponse update(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID id,
            @Valid @RequestBody DevSkillRequest request) {
        return service.update(user.id(), id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Tira a habilidade do mapa")
    public void delete(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable UUID id) {
        service.delete(user.id(), id);
    }
}
