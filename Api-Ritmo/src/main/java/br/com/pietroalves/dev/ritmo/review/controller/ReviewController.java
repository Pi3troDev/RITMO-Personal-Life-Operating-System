package br.com.pietroalves.dev.ritmo.review.controller;

import br.com.pietroalves.dev.ritmo.common.PageResponse;
import br.com.pietroalves.dev.ritmo.review.dto.ReviewOverviewResponse;
import br.com.pietroalves.dev.ritmo.review.dto.ReviewResponse;
import br.com.pietroalves.dev.ritmo.review.dto.SaveReviewRequest;
import br.com.pietroalves.dev.ritmo.review.model.ReviewType;
import br.com.pietroalves.dev.ritmo.review.service.ReviewService;
import br.com.pietroalves.dev.ritmo.security.AuthenticatedUser;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import java.time.LocalDate;
import java.util.UUID;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Revisão semanal e mensal. */
@RestController
@RequestMapping("/api/v1/reviews")
@Tag(name = "Revisões", description = "Os números do período e a reflexão sobre eles")
public class ReviewController {

    private final ReviewService service;

    public ReviewController(ReviewService service) {
        this.service = service;
    }

    @GetMapping("/{type}")
    @Operation(summary = "Os números e a reflexão do período que contém a data (padrão: hoje)")
    public ReviewOverviewResponse overview(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable ReviewType type,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return service.overview(user.id(), type, date);
    }

    @PutMapping("/{type}/{date}")
    @Operation(summary = "Salva a reflexão do período; concluir congela os números")
    public ReviewOverviewResponse save(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable ReviewType type,
            @PathVariable @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @Valid @RequestBody SaveReviewRequest request) {
        return service.save(user.id(), type, date, request);
    }

    @GetMapping
    @Operation(summary = "Histórico de revisões salvas, da mais recente para a mais antiga")
    public PageResponse<ReviewResponse> history(
            @AuthenticationPrincipal AuthenticatedUser user,
            @RequestParam ReviewType type,
            @RequestParam(defaultValue = "0") @Min(0) @Max(10000) int page) {
        return service.history(user.id(), type, page);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Apaga uma revisão")
    public void delete(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable UUID id) {
        service.delete(user.id(), id);
    }
}
