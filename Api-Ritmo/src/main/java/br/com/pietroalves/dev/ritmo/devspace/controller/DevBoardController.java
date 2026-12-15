package br.com.pietroalves.dev.ritmo.devspace.controller;

import br.com.pietroalves.dev.ritmo.devspace.dto.BoardResponse;
import br.com.pietroalves.dev.ritmo.devspace.dto.BoardSummaryResponse;
import br.com.pietroalves.dev.ritmo.devspace.dto.CreateBoardRequest;
import br.com.pietroalves.dev.ritmo.devspace.dto.UpdateBoardRequest;
import br.com.pietroalves.dev.ritmo.devspace.service.DevBoardService;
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

/** Os quadros de fluxos e rascunhos. */
@RestController
@RequestMapping("/api/v1/dev/boards")
@Tag(name = "Dev Space: quadros", description = "Quadros para montar fluxos e rascunhar aplicações")
public class DevBoardController {

    private final DevBoardService service;

    public DevBoardController(DevBoardService service) {
        this.service = service;
    }

    @GetMapping
    @Operation(summary = "Lista os quadros, sem os desenhos")
    public List<BoardSummaryResponse> list(@AuthenticationPrincipal AuthenticatedUser user) {
        return service.list(user.id());
    }

    @GetMapping("/{id}")
    @Operation(summary = "Abre um quadro com o desenho")
    public BoardResponse get(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable UUID id) {
        return service.get(user.id(), id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Cria um quadro")
    public BoardResponse create(
            @AuthenticationPrincipal AuthenticatedUser user, @Valid @RequestBody CreateBoardRequest request) {
        return service.create(user.id(), request);
    }

    @PutMapping("/{id}")
    @Operation(summary = "Salva o quadro; recusa (409) se outra aba salvou antes")
    public BoardResponse update(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID id,
            @Valid @RequestBody UpdateBoardRequest request) {
        return service.update(user.id(), id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Apaga o quadro")
    public void delete(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable UUID id) {
        service.delete(user.id(), id);
    }
}
