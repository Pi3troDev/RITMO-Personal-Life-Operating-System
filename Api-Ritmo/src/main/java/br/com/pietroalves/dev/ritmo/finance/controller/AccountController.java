package br.com.pietroalves.dev.ritmo.finance.controller;

import br.com.pietroalves.dev.ritmo.security.AuthenticatedUser;
import br.com.pietroalves.dev.ritmo.finance.dto.AccountRequest;
import br.com.pietroalves.dev.ritmo.finance.dto.AccountResponse;
import br.com.pietroalves.dev.ritmo.finance.dto.AccountValueRequest;
import br.com.pietroalves.dev.ritmo.finance.service.AccountService;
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

/** Contas, reservas e investimentos. */
@RestController
@RequestMapping("/api/v1/finance/accounts")
@Tag(name = "Finanças", description = "Controle financeiro pessoal, informado à mão; só o dono vê")
public class AccountController {

    private final AccountService service;

    public AccountController(AccountService service) {
        this.service = service;
    }

    @GetMapping
    @Operation(summary = "Lista as contas com o saldo calculado")
    public List<AccountResponse> list(@AuthenticationPrincipal AuthenticatedUser user) {
        return service.list(user.id());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Cria uma conta")
    public AccountResponse create(
            @AuthenticationPrincipal AuthenticatedUser user, @Valid @RequestBody AccountRequest request) {
        return service.create(user.id(), request);
    }

    @PutMapping("/{id}")
    @Operation(summary = "Edita ou arquiva uma conta")
    public AccountResponse update(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID id,
            @Valid @RequestBody AccountRequest request) {
        return service.update(user.id(), id, request);
    }

    @PutMapping("/{id}/value")
    @Operation(summary = "Informa quanto um investimento vale hoje")
    public AccountResponse informValue(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID id,
            @Valid @RequestBody AccountValueRequest request) {
        return service.informValue(user.id(), id, request.currentValueCents());
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Apaga uma conta sem lançamentos")
    public void delete(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable UUID id) {
        service.delete(user.id(), id);
    }
}
