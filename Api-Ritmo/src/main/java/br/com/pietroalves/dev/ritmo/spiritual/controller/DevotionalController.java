package br.com.pietroalves.dev.ritmo.spiritual.controller;

import br.com.pietroalves.dev.ritmo.security.AuthenticatedUser;
import br.com.pietroalves.dev.ritmo.spiritual.dto.DevotionalResponse;
import br.com.pietroalves.dev.ritmo.spiritual.dto.DevotionalUpsertRequest;
import br.com.pietroalves.dev.ritmo.spiritual.service.DevotionalService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.time.LocalDate;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Devocional do dia. */
@RestController
@RequestMapping("/api/v1/spiritual/devotionals")
@Tag(name = "Espiritualidade", description = "Dados sensíveis: só o dono vê")
public class DevotionalController {

    private final DevotionalService service;

    public DevotionalController(DevotionalService service) {
        this.service = service;
    }

    @GetMapping
    @Operation(summary = "Os devocionais mais recentes (até 100)")
    public List<DevotionalResponse> list(
            @AuthenticationPrincipal AuthenticatedUser user) {
        return service.latest(user.id());
    }

    @GetMapping("/{date}")
    @Operation(summary = "O devocional de um dia")
    public DevotionalResponse get(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable LocalDate date) {
        return service.get(user.id(), date);
    }

    @PutMapping("/{date}")
    @Operation(summary = "Cria ou substitui o devocional do dia")
    public DevotionalResponse save(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable LocalDate date,
            @Valid @RequestBody DevotionalUpsertRequest request) {
        return service.save(user.id(), date, request);
    }

    @DeleteMapping("/{date}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Apaga o devocional do dia")
    public void delete(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable LocalDate date) {
        service.delete(user.id(), date);
    }
}
