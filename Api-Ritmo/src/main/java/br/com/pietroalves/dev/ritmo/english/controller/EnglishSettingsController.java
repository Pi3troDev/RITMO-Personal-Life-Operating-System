package br.com.pietroalves.dev.ritmo.english.controller;

import br.com.pietroalves.dev.ritmo.english.dto.SettingsRequest;
import br.com.pietroalves.dev.ritmo.english.dto.SettingsResponse;
import br.com.pietroalves.dev.ritmo.english.service.EnglishSettingsService;
import br.com.pietroalves.dev.ritmo.security.AuthenticatedUser;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Inglês: palavras para achar as aulas, meta semanal e níveis. */
@RestController
@RequestMapping("/api/v1/english/settings")
@Tag(name = "Inglês: configurações", description = "Meta, nível e palavras-chave das aulas")
public class EnglishSettingsController {

    private final EnglishSettingsService service;

    public EnglishSettingsController(EnglishSettingsService service) {
        this.service = service;
    }

    @GetMapping
    @Operation(summary = "As configurações (o padrão, se nunca foram salvas)")
    public SettingsResponse get(@AuthenticationPrincipal AuthenticatedUser user) {
        return service.get(user.id());
    }

    @PutMapping
    @Operation(summary = "Troca todas as configurações")
    public SettingsResponse replace(
            @AuthenticationPrincipal AuthenticatedUser user, @Valid @RequestBody SettingsRequest request) {
        return service.replace(user.id(), request);
    }
}
