package br.com.pietroalves.dev.ritmo.reading.controller;

import br.com.pietroalves.dev.ritmo.reading.dto.QuoteRequest;
import br.com.pietroalves.dev.ritmo.reading.dto.QuoteResponse;
import br.com.pietroalves.dev.ritmo.reading.service.BookQuoteService;
import br.com.pietroalves.dev.ritmo.security.AuthenticatedUser;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** As citações guardadas de um livro. */
@RestController
@RequestMapping("/api/v1/books/{bookId}/quotes")
@Tag(name = "Leitura")
public class BookQuoteController {

    private final BookQuoteService service;

    public BookQuoteController(BookQuoteService service) {
        this.service = service;
    }

    @GetMapping
    @Operation(summary = "Lista as citações, da mais nova para a mais antiga")
    public List<QuoteResponse> list(
            @AuthenticationPrincipal AuthenticatedUser user, @PathVariable UUID bookId) {
        return service.list(user.id(), bookId);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Guarda uma citação")
    public QuoteResponse create(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID bookId,
            @Valid @RequestBody QuoteRequest request) {
        return service.create(user.id(), bookId, request);
    }

    @DeleteMapping("/{quoteId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Apaga uma citação")
    public void delete(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID bookId,
            @PathVariable UUID quoteId) {
        service.delete(user.id(), bookId, quoteId);
    }
}
