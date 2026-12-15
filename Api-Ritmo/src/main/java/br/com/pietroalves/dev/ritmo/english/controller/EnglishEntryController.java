package br.com.pietroalves.dev.ritmo.english.controller;

import br.com.pietroalves.dev.ritmo.english.dto.EntryRequest;
import br.com.pietroalves.dev.ritmo.english.dto.EntryResponse;
import br.com.pietroalves.dev.ritmo.english.service.EnglishEntryService;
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

/** Inglês: o diário de escrita. */
@RestController
@RequestMapping("/api/v1/english/entries")
@Tag(name = "Inglês: diário de escrita", description = "Textos escritos em inglês")
public class EnglishEntryController {

    private final EnglishEntryService service;

    public EnglishEntryController(EnglishEntryService service) {
        this.service = service;
    }

    @GetMapping
    @Operation(summary = "Lista os textos, os mais recentes primeiro")
    public List<EntryResponse> list(@AuthenticationPrincipal AuthenticatedUser user) {
        return service.list(user.id());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Guarda um texto")
    public EntryResponse create(
            @AuthenticationPrincipal AuthenticatedUser user, @Valid @RequestBody EntryRequest request) {
        return service.create(user.id(), request);
    }

    @PutMapping("/{id}")
    @Operation(summary = "Edita um texto")
    public EntryResponse update(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID id,
            @Valid @RequestBody EntryRequest request) {
        return service.update(user.id(), id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Apaga um texto")
    public void delete(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable UUID id) {
        service.delete(user.id(), id);
    }
}
