package br.com.pietroalves.dev.ritmo.spiritual.controller;

import br.com.pietroalves.dev.ritmo.security.AuthenticatedUser;
import br.com.pietroalves.dev.ritmo.spiritual.dto.PrayerResponse;
import br.com.pietroalves.dev.ritmo.spiritual.dto.PrayerUpsertRequest;
import br.com.pietroalves.dev.ritmo.spiritual.service.PrayerService;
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

/** Pedidos de oração. */
@RestController
@RequestMapping("/api/v1/spiritual/prayer-requests")
@Tag(name = "Espiritualidade", description = "Dados sensíveis: só o dono vê")
public class PrayerController {

    private final PrayerService service;

    public PrayerController(PrayerService service) {
        this.service = service;
    }

    @GetMapping
    @Operation(summary = "Lista os pedidos")
    public List<PrayerResponse> list(
            @AuthenticationPrincipal AuthenticatedUser user) {
        return service.list(user.id());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Cria um registro")
    public PrayerResponse create(
            @AuthenticationPrincipal AuthenticatedUser user,
            @Valid @RequestBody PrayerUpsertRequest request) {
        return service.create(user.id(), request);
    }

    @PutMapping("/{id}")
    @Operation(summary = "Edita")
    public PrayerResponse update(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID id,
            @Valid @RequestBody PrayerUpsertRequest request) {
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
