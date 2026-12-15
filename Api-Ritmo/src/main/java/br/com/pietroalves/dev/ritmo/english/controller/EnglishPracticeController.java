package br.com.pietroalves.dev.ritmo.english.controller;

import br.com.pietroalves.dev.ritmo.english.dto.PracticeRequest;
import br.com.pietroalves.dev.ritmo.english.dto.PracticeResponse;
import br.com.pietroalves.dev.ritmo.english.service.EnglishPracticeService;
import br.com.pietroalves.dev.ritmo.security.AuthenticatedUser;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Inglês: o registro de prática (ouvir, ler, falar, escrever). */
@RestController
@RequestMapping("/api/v1/english/practice")
@Tag(name = "Inglês: prática", description = "Minutos praticados por habilidade")
public class EnglishPracticeController {

    private final EnglishPracticeService service;

    public EnglishPracticeController(EnglishPracticeService service) {
        this.service = service;
    }

    @GetMapping
    @Operation(summary = "Práticas de um período (de 1 a 400 dias), mais recentes primeiro")
    public List<PracticeResponse> list(
            @AuthenticationPrincipal AuthenticatedUser user,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return service.list(user.id(), from, to);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Registra uma prática")
    public PracticeResponse create(
            @AuthenticationPrincipal AuthenticatedUser user, @Valid @RequestBody PracticeRequest request) {
        return service.create(user.id(), request);
    }

    @PutMapping("/{id}")
    @Operation(summary = "Corrige uma prática")
    public PracticeResponse update(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID id,
            @Valid @RequestBody PracticeRequest request) {
        return service.update(user.id(), id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Apaga uma prática")
    public void delete(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable UUID id) {
        service.delete(user.id(), id);
    }
}
