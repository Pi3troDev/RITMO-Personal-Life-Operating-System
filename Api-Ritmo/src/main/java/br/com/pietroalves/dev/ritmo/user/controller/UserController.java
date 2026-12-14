package br.com.pietroalves.dev.ritmo.user.controller;

import br.com.pietroalves.dev.ritmo.security.AuthenticatedUser;
import br.com.pietroalves.dev.ritmo.user.dto.DeleteAccountRequest;
import br.com.pietroalves.dev.ritmo.user.dto.UpdateProfileRequest;
import br.com.pietroalves.dev.ritmo.user.dto.UserProfileResponse;
import br.com.pietroalves.dev.ritmo.user.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Controller (o "C" do MVC): só recebe a requisição, delega ao service e devolve o DTO. */
@RestController
@RequestMapping("/api/v1/users/me")
@Tag(name = "Usuário", description = "Perfil e preferências de quem está logado")
public class UserController {

    private final UserService service;

    public UserController(UserService service) {
        this.service = service;
    }

    @GetMapping
    @Operation(summary = "Perfil e preferências do usuário logado")
    public UserProfileResponse me(@AuthenticationPrincipal AuthenticatedUser user) {
        return service.getProfile(user.id());
    }

    @PatchMapping
    @Operation(summary = "Atualiza nome e/ou preferências (só os campos enviados)")
    public UserProfileResponse update(
            @AuthenticationPrincipal AuthenticatedUser user, @Valid @RequestBody UpdateProfileRequest request) {
        return service.updateProfile(user.id(), request);
    }

    @DeleteMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Apaga a conta e todos os dados (exige a senha)")
    public void delete(
            @AuthenticationPrincipal AuthenticatedUser user, @Valid @RequestBody DeleteAccountRequest request) {
        service.deleteAccount(user.id(), request.password());
    }
}
