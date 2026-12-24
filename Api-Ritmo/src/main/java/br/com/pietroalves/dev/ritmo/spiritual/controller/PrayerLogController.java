package br.com.pietroalves.dev.ritmo.spiritual.controller;

import br.com.pietroalves.dev.ritmo.security.AuthenticatedUser;
import br.com.pietroalves.dev.ritmo.spiritual.dto.PrayerLogRequest;
import br.com.pietroalves.dev.ritmo.spiritual.dto.PrayerLogResponse;
import br.com.pietroalves.dev.ritmo.spiritual.service.PrayerLogService;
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
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Momentos de oração. */
@RestController
@RequestMapping("/api/v1/spiritual/prayer-logs")
@Tag(name = "Espiritualidade", description = "Dados sensíveis: só o dono vê")
public class PrayerLogController {

    private final PrayerLogService service;

    public PrayerLogController(PrayerLogService service) {
        this.service = service;
    }

    @GetMapping
    @Operation(summary = "Lista os momentos mais recentes (até 100)")
    public List<PrayerLogResponse> list(
            @AuthenticationPrincipal AuthenticatedUser user) {
        return service.latest(user.id());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Cria um registro")
    public PrayerLogResponse create(
            @AuthenticationPrincipal AuthenticatedUser user,
            @Valid @RequestBody PrayerLogRequest request) {
        return service.create(user.id(), request);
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
