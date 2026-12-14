package br.com.pietroalves.dev.ritmo.day.controller;

import br.com.pietroalves.dev.ritmo.day.dto.DayOverview;
import br.com.pietroalves.dev.ritmo.day.dto.ReflectionRequest;
import br.com.pietroalves.dev.ritmo.day.dto.ReflectionResponse;
import br.com.pietroalves.dev.ritmo.day.dto.SetFocusRequest;
import br.com.pietroalves.dev.ritmo.day.service.DayService;
import br.com.pietroalves.dev.ritmo.day.service.ReflectionService;
import br.com.pietroalves.dev.ritmo.security.AuthenticatedUser;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.time.LocalDate;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** O "Meu Dia". */
@RestController
@RequestMapping("/api/v1/day")
@Tag(name = "Meu Dia", description = "Visão do dia, foco e reflexão")
public class DayController {

    private final DayService service;
    private final ReflectionService reflections;

    public DayController(DayService service, ReflectionService reflections) {
        this.service = service;
        this.reflections = reflections;
    }

    @GetMapping
    @Operation(summary = "O dia: compromissos, tarefas, atrasadas, foco e totais (sem data = hoje)")
    public DayOverview overview(
            @AuthenticationPrincipal AuthenticatedUser user,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return service.overview(user.id(), date);
    }

    @PutMapping("/{date}/focus")
    @Operation(summary = "Escolhe as prioridades do dia (até 3)")
    public DayOverview focus(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @Valid @RequestBody SetFocusRequest request) {
        service.setFocus(user.id(), date, request.taskIds());
        return service.overview(user.id(), date);
    }

    @PutMapping("/{date}/reflection")
    @Operation(summary = "Grava o humor e a reflexão do dia")
    public ReflectionResponse reflection(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @Valid @RequestBody ReflectionRequest request) {
        return reflections.save(user.id(), date, request);
    }
}
