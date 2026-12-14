package br.com.pietroalves.dev.ritmo.performance.controller;

import br.com.pietroalves.dev.ritmo.performance.dto.Performance;
import br.com.pietroalves.dev.ritmo.performance.service.PerformanceService;
import br.com.pietroalves.dev.ritmo.security.AuthenticatedUser;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.time.LocalDate;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Desempenho da semana e do mês. */
@RestController
@RequestMapping("/api/v1/performance")
@Tag(name = "Desempenho", description = "O que aconteceu em um período")
public class PerformanceController {

    private final PerformanceService service;

    public PerformanceController(PerformanceService service) {
        this.service = service;
    }

    @GetMapping
    @Operation(summary = "Concluídas, compromissos e humor por dia, e esforço por área (de 1 a 62 dias)")
    public Performance performance(
            @AuthenticationPrincipal AuthenticatedUser user,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return service.between(user.id(), from, to);
    }
}
