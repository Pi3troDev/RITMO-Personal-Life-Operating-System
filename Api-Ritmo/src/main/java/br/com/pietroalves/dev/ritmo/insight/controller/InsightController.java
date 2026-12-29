package br.com.pietroalves.dev.ritmo.insight.controller;

import br.com.pietroalves.dev.ritmo.insight.dto.InsightsResponse;
import br.com.pietroalves.dev.ritmo.insight.service.InsightService;
import br.com.pietroalves.dev.ritmo.security.AuthenticatedUser;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Os padrões calculados a partir dos dados do próprio usuário. */
@RestController
@RequestMapping("/api/v1/insights")
@Tag(name = "Insights", description = "Contagens e coincidências nos registros do usuário; sem IA e só leitura")
public class InsightController {

    private final InsightService service;

    public InsightController(InsightService service) {
        this.service = service;
    }

    @GetMapping
    @Operation(summary = "Padrões com amostra suficiente e o que ainda falta registrar")
    public InsightsResponse insights(@AuthenticationPrincipal AuthenticatedUser user) {
        return service.insights(user.id());
    }
}
