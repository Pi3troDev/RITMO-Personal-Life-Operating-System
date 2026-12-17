package br.com.pietroalves.dev.ritmo.reading.controller;

import br.com.pietroalves.dev.ritmo.reading.dto.BookRequest;
import br.com.pietroalves.dev.ritmo.reading.dto.BookResponse;
import br.com.pietroalves.dev.ritmo.reading.dto.ProgressRequest;
import br.com.pietroalves.dev.ritmo.reading.dto.ReadingLogResponse;
import br.com.pietroalves.dev.ritmo.reading.dto.ReadingSummaryResponse;
import br.com.pietroalves.dev.ritmo.reading.service.BookCoverService;
import br.com.pietroalves.dev.ritmo.reading.service.BookService;
import br.com.pietroalves.dev.ritmo.reading.service.ReadingSummaryService;
import br.com.pietroalves.dev.ritmo.security.AuthenticatedUser;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

/** A estante de livros e o avanço da leitura. */
@RestController
@RequestMapping("/api/v1/books")
@Tag(name = "Leitura", description = "Os livros do usuário; só ele vê a estante, as capas e o histórico")
public class BookController {

    private final BookService service;
    private final BookCoverService uploads;
    private final ReadingSummaryService summaries;

    public BookController(BookService service, BookCoverService uploads, ReadingSummaryService summaries) {
        this.service = service;
        this.uploads = uploads;
        this.summaries = summaries;
    }

    @GetMapping
    @Operation(summary = "Lista os livros, do mais novo para o mais antigo")
    public List<BookResponse> list(@AuthenticationPrincipal AuthenticatedUser user) {
        return service.list(user.id());
    }

    @GetMapping("/summary")
    @Operation(summary = "Páginas por dia, sequência e livros terminados no ano")
    public ReadingSummaryResponse summary(@AuthenticationPrincipal AuthenticatedUser user) {
        return summaries.summary(user.id());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Adiciona um livro")
    public BookResponse create(
            @AuthenticationPrincipal AuthenticatedUser user, @Valid @RequestBody BookRequest request) {
        return service.create(user.id(), request);
    }

    @PutMapping("/{id}")
    @Operation(summary = "Edita os dados e a situação de um livro")
    public BookResponse update(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID id,
            @Valid @RequestBody BookRequest request) {
        return service.update(user.id(), id, request);
    }

    @PutMapping("/{id}/progress")
    @Operation(summary = "Informa a página atual e registra a leitura de hoje")
    public BookResponse progress(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID id,
            @Valid @RequestBody ProgressRequest request) {
        return service.progress(user.id(), id, request.page());
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Apaga o livro, a capa, o histórico e as citações")
    public void delete(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable UUID id) {
        service.delete(user.id(), id);
    }

    @GetMapping("/{id}/logs")
    @Operation(summary = "O histórico de leitura do livro")
    public List<ReadingLogResponse> history(
            @AuthenticationPrincipal AuthenticatedUser user, @PathVariable UUID id) {
        return service.history(user.id(), id);
    }

    @DeleteMapping("/{id}/logs/{logId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Apaga um registro do histórico")
    public void deleteLog(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID id,
            @PathVariable UUID logId) {
        service.deleteLog(user.id(), id, logId);
    }

    @PutMapping(path = "/{id}/cover", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Operation(summary = "Envia a capa (JPG ou PNG, até 8 MB)")
    public BookResponse saveCover(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID id,
            @RequestPart("file") MultipartFile file) {
        return uploads.upload(user.id(), id, file);
    }

    @GetMapping("/{id}/cover")
    @Operation(summary = "Baixa a capa (JPEG)")
    public ResponseEntity<byte[]> cover(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable UUID id) {
        byte[] jpeg = service.cover(user.id(), id);
        return ResponseEntity.ok()
                .contentType(MediaType.IMAGE_JPEG)
                .cacheControl(CacheControl.noCache().cachePrivate())
                .body(jpeg);
    }

    @DeleteMapping("/{id}/cover")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Remove a capa")
    public void deleteCover(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable UUID id) {
        service.deleteCover(user.id(), id);
    }
}
