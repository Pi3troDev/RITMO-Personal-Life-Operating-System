package br.com.pietroalves.dev.ritmo.health.controller;

import br.com.pietroalves.dev.ritmo.health.dto.HistoryResponse;
import br.com.pietroalves.dev.ritmo.health.dto.TodayResponse;
import br.com.pietroalves.dev.ritmo.health.service.HealthOverviewService;
import br.com.pietroalves.dev.ritmo.security.AuthenticatedUser;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** As visões de leitura: hoje e histórico. */
@RestController
@RequestMapping("/api/v1/health")
@Tag(name = "Saúde: visões", description = "Hoje e histórico; só o dono vê")
public class HealthOverviewController {

    private final HealthOverviewService service;

    public HealthOverviewController(HealthOverviewService service) {
        this.service = service;
    }

    @GetMapping("/today")
    @Operation(summary = "Plano, treinos, água, sono e refeições de hoje, e a semana")
    public TodayResponse today(@AuthenticationPrincipal AuthenticatedUser user) {
        return service.today(user.id());
    }

    @GetMapping("/history")
    @Operation(summary = "Dias com registro e frequência das últimas 8 semanas")
    public HistoryResponse history(
            @AuthenticationPrincipal AuthenticatedUser user, @RequestParam(defaultValue = "30") int days) {
        return service.history(user.id(), days);
    }
}
