package br.com.pietroalves.dev.ritmo.english.controller;

import br.com.pietroalves.dev.ritmo.english.dto.SummaryResponse;
import br.com.pietroalves.dev.ritmo.english.service.EnglishSummaryService;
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

/** Inglês: o painel do dia. */
@RestController
@RequestMapping("/api/v1/english/summary")
@Tag(name = "Inglês: resumo", description = "Hoje, a semana, a sequência e os cartões")
public class EnglishSummaryController {

    private final EnglishSummaryService service;

    public EnglishSummaryController(EnglishSummaryService service) {
        this.service = service;
    }

    @GetMapping
    @Operation(summary = "Resumo do dia, da semana e sequência (sem data = hoje)")
    public SummaryResponse summary(
            @AuthenticationPrincipal AuthenticatedUser user,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return service.summary(user.id(), date);
    }
}
