package br.com.pietroalves.dev.ritmo.task.controller;

import br.com.pietroalves.dev.ritmo.security.AuthenticatedUser;
import br.com.pietroalves.dev.ritmo.task.dto.BoardResponse;
import br.com.pietroalves.dev.ritmo.task.service.BoardService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Quadro Kanban do usuário logado. */
@RestController
@RequestMapping("/api/v1/boards")
@Tag(name = "Quadros", description = "Quadro Kanban e suas colunas")
public class BoardController {

    private final BoardService service;

    public BoardController(BoardService service) {
        this.service = service;
    }

    @GetMapping("/default")
    @Operation(summary = "Quadro padrão com as colunas")
    public BoardResponse getDefault(@AuthenticationPrincipal AuthenticatedUser user) {
        return service.getDefault(user.id());
    }
}
