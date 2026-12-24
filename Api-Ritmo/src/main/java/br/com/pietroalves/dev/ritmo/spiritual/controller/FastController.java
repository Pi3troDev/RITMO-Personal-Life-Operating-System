package br.com.pietroalves.dev.ritmo.spiritual.controller;

import br.com.pietroalves.dev.ritmo.security.AuthenticatedUser;
import br.com.pietroalves.dev.ritmo.spiritual.dto.FastResponse;
import br.com.pietroalves.dev.ritmo.spiritual.dto.FastUpsertRequest;
import br.com.pietroalves.dev.ritmo.spiritual.service.FastService;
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

/** Registro de jejuns. */
@RestController
@RequestMapping("/api/v1/spiritual/fasts")
@Tag(name = "Espiritualidade", description = "Dados sensíveis: só o dono vê")
public class FastController {

    private final FastService service;

    public FastController(FastService service) {
        this.service = service;
    }

    @GetMapping
    @Operation(summary = "Lista os jejuns, do mais novo para o mais antigo")
    public List<FastResponse> list(
            @AuthenticationPrincipal AuthenticatedUser user) {
        return service.list(user.id());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Cria um registro")
    public FastResponse create(
            @AuthenticationPrincipal AuthenticatedUser user,
            @Valid @RequestBody FastUpsertRequest request) {
        return service.create(user.id(), request);
    }

    @PutMapping("/{id}")
    @Operation(summary = "Edita")
    public FastResponse update(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID id,
            @Valid @RequestBody FastUpsertRequest request) {
        return service.update(user.id(), id, request);
    }

    @PostMapping("/{id}/end")
    @Operation(summary = "Encerra o jejum em andamento")
    public FastResponse end(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID id) {
        return service.end(user.id(), id);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Apaga")
    public void delete(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID id) {
        service.delete(user.id(), id);
    }
}
