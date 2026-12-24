package br.com.pietroalves.dev.ritmo.finance.controller;

import br.com.pietroalves.dev.ritmo.security.AuthenticatedUser;
import br.com.pietroalves.dev.ritmo.finance.dto.BudgetRequest;
import br.com.pietroalves.dev.ritmo.finance.dto.BudgetResponse;
import br.com.pietroalves.dev.ritmo.finance.service.BudgetService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** O planejamento mensal por categoria. A comparação com o realizado vem na visão geral. */
@RestController
@RequestMapping("/api/v1/finance/budgets")
@Tag(name = "Finanças")
public class BudgetController {

    private final BudgetService service;

    public BudgetController(BudgetService service) {
        this.service = service;
    }

    @PutMapping
    @Operation(summary = "Define quanto planeja gastar numa categoria num mês")
    public BudgetResponse save(
            @AuthenticationPrincipal AuthenticatedUser user, @Valid @RequestBody BudgetRequest request) {
        return service.save(user.id(), request);
    }

    @DeleteMapping("/{categoryId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Remove o planejado de uma categoria num mês (AAAA-MM)")
    public void delete(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID categoryId,
            @RequestParam String month) {
        service.delete(user.id(), categoryId, month);
    }
}
