package br.com.pietroalves.dev.ritmo.spiritual.controller;

import br.com.pietroalves.dev.ritmo.security.AuthenticatedUser;
import br.com.pietroalves.dev.ritmo.spiritual.dto.VerseResponse;
import br.com.pietroalves.dev.ritmo.spiritual.dto.VerseUpsertRequest;
import br.com.pietroalves.dev.ritmo.spiritual.service.VerseService;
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

/** Versículos guardados. */
@RestController
@RequestMapping("/api/v1/spiritual/verses")
@Tag(name = "Espiritualidade", description = "Dados sensíveis: só o dono vê")
public class VerseController {

    private final VerseService service;

    public VerseController(VerseService service) {
        this.service = service;
    }

    @GetMapping
    @Operation(summary = "Lista os versículos")
    public List<VerseResponse> list(
            @AuthenticationPrincipal AuthenticatedUser user) {
        return service.list(user.id());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Cria um registro")
    public VerseResponse create(
            @AuthenticationPrincipal AuthenticatedUser user,
            @Valid @RequestBody VerseUpsertRequest request) {
        return service.create(user.id(), request);
    }

    @PutMapping("/{id}")
    @Operation(summary = "Edita")
    public VerseResponse update(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID id,
            @Valid @RequestBody VerseUpsertRequest request) {
        return service.update(user.id(), id, request);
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
