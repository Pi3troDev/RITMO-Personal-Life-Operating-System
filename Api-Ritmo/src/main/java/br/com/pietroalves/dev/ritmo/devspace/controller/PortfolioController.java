package br.com.pietroalves.dev.ritmo.devspace.controller;

import br.com.pietroalves.dev.ritmo.devspace.dto.PortfolioSettings;
import br.com.pietroalves.dev.ritmo.devspace.dto.PublicPortfolio;
import br.com.pietroalves.dev.ritmo.devspace.service.PortfolioService;
import br.com.pietroalves.dev.ritmo.security.AuthenticatedUser;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

/** Portfólio: configuração do dono e a página pública. */
@RestController
@Tag(name = "Dev Space: portfólio", description = "Página pública, desligada por padrão.")
public class PortfolioController {

    private final PortfolioService service;

    public PortfolioController(PortfolioService service) {
        this.service = service;
    }

    /** 204 enquanto não houver configuração. */
    @GetMapping("/api/v1/dev/portfolio")
    public ResponseEntity<PortfolioSettings> settings(@AuthenticationPrincipal AuthenticatedUser user) {
        return service.settings(user.id()).map(ResponseEntity::ok).orElseGet(() -> ResponseEntity.noContent().build());
    }

    @PutMapping("/api/v1/dev/portfolio")
    public PortfolioSettings save(
            @AuthenticationPrincipal AuthenticatedUser user, @Valid @RequestBody PortfolioSettings request) {
        return service.save(user.id(), request);
    }

    @GetMapping("/api/v1/public/portfolios/{slug}")
    public PublicPortfolio publicView(@PathVariable String slug) {
        return service.publicView(slug);
    }
}
