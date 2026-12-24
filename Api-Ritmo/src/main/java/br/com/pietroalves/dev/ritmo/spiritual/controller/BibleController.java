package br.com.pietroalves.dev.ritmo.spiritual.controller;

import br.com.pietroalves.dev.ritmo.security.AuthenticatedUser;
import br.com.pietroalves.dev.ritmo.spiritual.dto.BiblePlanUpsertRequest;
import br.com.pietroalves.dev.ritmo.spiritual.dto.BibleProgressResponse;
import br.com.pietroalves.dev.ritmo.spiritual.service.BibleService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Capítulos lidos e meta de leitura. */
@RestController
@RequestMapping("/api/v1/spiritual/bible")
@Tag(name = "Espiritualidade", description = "Dados sensíveis: só o dono vê")
public class BibleController {

    private final BibleService service;

    public BibleController(BibleService service) {
        this.service = service;
    }

    @GetMapping
    @Operation(summary = "Os capítulos lidos e a meta")
    public BibleProgressResponse progress(
            @AuthenticationPrincipal AuthenticatedUser user) {
        return service.progress(user.id());
    }

    @PutMapping("/{book}/chapters/{chapter}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Marca um capítulo como lido")
    public void markChapter(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable String book,
            @PathVariable int chapter) {
        service.markChapter(user.id(), book, chapter);
    }

    @DeleteMapping("/{book}/chapters/{chapter}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Desmarca um capítulo")
    public void unmarkChapter(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable String book,
            @PathVariable int chapter) {
        service.unmarkChapter(user.id(), book, chapter);
    }

    @PutMapping("/{book}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Marca o livro inteiro")
    public void markBook(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable String book) {
        service.markBook(user.id(), book);
    }

    @DeleteMapping("/{book}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Desmarca o livro inteiro")
    public void unmarkBook(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable String book) {
        service.unmarkBook(user.id(), book);
    }

    @PutMapping("/plan")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Define a meta de leitura")
    public void savePlan(
            @AuthenticationPrincipal AuthenticatedUser user,
            @Valid @RequestBody BiblePlanUpsertRequest request) {
        service.savePlan(user.id(), request);
    }

    @DeleteMapping("/plan")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Apaga a meta de leitura")
    public void deletePlan(
            @AuthenticationPrincipal AuthenticatedUser user) {
        service.deletePlan(user.id());
    }
}
