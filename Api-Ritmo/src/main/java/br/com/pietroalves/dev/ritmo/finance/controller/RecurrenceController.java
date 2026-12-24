package br.com.pietroalves.dev.ritmo.finance.controller;

import br.com.pietroalves.dev.ritmo.security.AuthenticatedUser;
import br.com.pietroalves.dev.ritmo.finance.dto.LaunchRequest;
import br.com.pietroalves.dev.ritmo.finance.dto.RecurrenceRequest;
import br.com.pietroalves.dev.ritmo.finance.dto.RecurrenceResponse;
import br.com.pietroalves.dev.ritmo.finance.dto.TransactionResponse;
import br.com.pietroalves.dev.ritmo.finance.service.RecurrenceService;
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
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Contas fixas, que se repetem todo mês. */
@RestController
@RequestMapping("/api/v1/finance/recurrences")
@Tag(name = "Finanças")
public class RecurrenceController {

    private final RecurrenceService service;

    public RecurrenceController(RecurrenceService service) {
        this.service = service;
    }

    @GetMapping
    @Operation(summary = "Lista as contas fixas e se já foram lançadas no mês")
    public List<RecurrenceResponse> list(
            @AuthenticationPrincipal AuthenticatedUser user, @RequestParam(required = false) String month) {
        return service.list(user.id(), month);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Cria uma conta fixa")
    public RecurrenceResponse create(
            @AuthenticationPrincipal AuthenticatedUser user, @Valid @RequestBody RecurrenceRequest request) {
        return service.create(user.id(), request);
    }

    @PutMapping("/{id}")
    @Operation(summary = "Edita ou pausa uma conta fixa")
    public RecurrenceResponse update(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID id,
            @Valid @RequestBody RecurrenceRequest request) {
        return service.update(user.id(), id, request);
    }

    @PostMapping("/{id}/launch")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Lança a conta fixa de um mês")
    public TransactionResponse launch(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID id,
            @Valid @RequestBody LaunchRequest request) {
        return service.launch(user.id(), id, request.month());
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Apaga a conta fixa; os lançamentos ficam")
    public void delete(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable UUID id) {
        service.delete(user.id(), id);
    }
}
