package br.com.pietroalves.dev.ritmo.english.controller;

import br.com.pietroalves.dev.ritmo.english.dto.CardRequest;
import br.com.pietroalves.dev.ritmo.english.dto.CardResponse;
import br.com.pietroalves.dev.ritmo.english.dto.ReviewRequest;
import br.com.pietroalves.dev.ritmo.english.service.EnglishCardService;
import br.com.pietroalves.dev.ritmo.security.AuthenticatedUser;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Inglês: os cartões de vocabulário e as revisões. */
@RestController
@RequestMapping("/api/v1/english/cards")
@Tag(name = "Inglês: cartões", description = "Vocabulário com revisão espaçada")
public class EnglishCardController {

    private final EnglishCardService service;

    public EnglishCardController(EnglishCardService service) {
        this.service = service;
    }

    @GetMapping
    @Operation(summary = "Lista os cartões; com due, só os a revisar até a data (até 200, mais atrasados primeiro)")
    public List<CardResponse> list(
            @AuthenticationPrincipal AuthenticatedUser user,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate due) {
        return service.list(user.id(), due);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Cria um cartão, para revisar hoje")
    public CardResponse create(
            @AuthenticationPrincipal AuthenticatedUser user, @Valid @RequestBody CardRequest request) {
        return service.create(user.id(), request);
    }

    @PutMapping("/{id}")
    @Operation(summary = "Edita um cartão (o andamento da revisão não muda)")
    public CardResponse update(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID id,
            @Valid @RequestBody CardRequest request) {
        return service.update(user.id(), id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Exclui um cartão")
    public void delete(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable UUID id) {
        service.delete(user.id(), id);
    }

    @PostMapping("/{id}/review")
    @Operation(summary = "Registra uma revisão e devolve o cartão com a nova data")
    public CardResponse review(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID id,
            @Valid @RequestBody ReviewRequest request) {
        return service.review(user.id(), id, request);
    }
}
