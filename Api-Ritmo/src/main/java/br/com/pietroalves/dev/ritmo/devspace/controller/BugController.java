package br.com.pietroalves.dev.ritmo.devspace.controller;

import br.com.pietroalves.dev.ritmo.devspace.dto.BugRequest;
import br.com.pietroalves.dev.ritmo.devspace.dto.BugResponse;
import br.com.pietroalves.dev.ritmo.devspace.service.BugEntryService;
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

/** O diário de bugs. */
@RestController
@RequestMapping("/api/v1/dev/bugs")
@Tag(name = "Dev Space: diário de bugs", description = "O diário de bugs.")
public class BugController {

    private final BugEntryService service;

    public BugController(BugEntryService service) {
        this.service = service;
    }

    @GetMapping
    @Operation(summary = "Lista os registros, os mais recentes primeiro")
    public List<BugResponse> list(@AuthenticationPrincipal AuthenticatedUser user) {
        return service.list(user.id());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Anota um bug")
    public BugResponse create(
            @AuthenticationPrincipal AuthenticatedUser user, @Valid @RequestBody BugRequest request) {
        return service.create(user.id(), request);
    }

    @PutMapping("/{id}")
    @Operation(summary = "Edita um registro")
    public BugResponse update(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID id,
            @Valid @RequestBody BugRequest request) {
        return service.update(user.id(), id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Apaga um registro")
    public void delete(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable UUID id) {
        service.delete(user.id(), id);
    }
}
