package br.com.pietroalves.dev.ritmo.finance.controller;

import br.com.pietroalves.dev.ritmo.security.AuthenticatedUser;
import br.com.pietroalves.dev.ritmo.finance.dto.OverviewResponse;
import br.com.pietroalves.dev.ritmo.finance.service.OverviewService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** A visão geral das finanças. */
@RestController
@RequestMapping("/api/v1/finance/overview")
@Tag(name = "Finanças")
public class FinanceOverviewController {

    private final OverviewService service;

    public FinanceOverviewController(OverviewService service) {
        this.service = service;
    }

    @GetMapping
    @Operation(summary = "Saldos de hoje e o resumo de um mês (AAAA-MM; sem ele, o atual)")
    public OverviewResponse overview(
            @AuthenticationPrincipal AuthenticatedUser user, @RequestParam(required = false) String month) {
        return service.overview(user.id(), month);
    }
}
