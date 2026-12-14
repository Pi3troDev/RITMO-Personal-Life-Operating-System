package br.com.pietroalves.dev.ritmo.note.controller;

import br.com.pietroalves.dev.ritmo.note.dto.PostItRequest;
import br.com.pietroalves.dev.ritmo.note.dto.PostItResponse;
import br.com.pietroalves.dev.ritmo.note.service.PostItService;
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
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Post-its do Meu Dia. */
@RestController
@RequestMapping("/api/v1/post-its")
@Tag(name = "Post-its", description = "Recados curtos no Meu Dia")
public class PostItController {

    private final PostItService service;

    public PostItController(PostItService service) {
        this.service = service;
    }

    @GetMapping
    @Operation(summary = "Lista os post-its, fixados primeiro")
    public List<PostItResponse> list(@AuthenticationPrincipal AuthenticatedUser user) {
        return service.list(user.id());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Cola um post-it")
    public PostItResponse create(
            @AuthenticationPrincipal AuthenticatedUser user, @Valid @RequestBody PostItRequest request) {
        return service.create(user.id(), request);
    }

    @PutMapping("/{id}")
    @Operation(summary = "Edita texto, cor ou fixação")
    public PostItResponse update(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID id,
            @Valid @RequestBody PostItRequest request) {
        return service.update(user.id(), id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Apaga um post-it")
    public void delete(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable UUID id) {
        service.delete(user.id(), id);
    }
}
