package br.com.pietroalves.dev.ritmo.agenda.controller;

import br.com.pietroalves.dev.ritmo.agenda.dto.CreateEventRequest;
import br.com.pietroalves.dev.ritmo.agenda.dto.EventResponse;
import br.com.pietroalves.dev.ritmo.agenda.dto.UpdateEventRequest;
import br.com.pietroalves.dev.ritmo.agenda.service.EventService;
import br.com.pietroalves.dev.ritmo.security.AuthenticatedUser;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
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

/** CRUD dos eventos do usuário logado. Para ver a agenda de um período, use {@code GET /agenda}. */
@RestController
@RequestMapping("/api/v1/events")
@Tag(name = "Agenda", description = "Eventos e a agenda do período")
public class EventController {

    private final EventService service;

    public EventController(EventService service) {
        this.service = service;
    }

    @GetMapping("/{id}")
    @Operation(summary = "Busca um evento")
    public EventResponse get(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable UUID id) {
        return service.get(user.id(), id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Cria um evento (com repetição diária ou semanal, se quiser)")
    public EventResponse create(
            @AuthenticationPrincipal AuthenticatedUser user, @Valid @RequestBody CreateEventRequest request) {
        return service.create(user.id(), request);
    }

    @PutMapping("/{id}")
    @Operation(summary = "Edita um evento (substitui todos os campos)")
    public EventResponse update(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID id,
            @Valid @RequestBody UpdateEventRequest request) {
        return service.update(user.id(), id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Apaga um evento (e toda a série, se for recorrente)")
    public void delete(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable UUID id) {
        service.delete(user.id(), id);
    }
}
