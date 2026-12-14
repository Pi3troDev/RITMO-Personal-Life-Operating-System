package br.com.pietroalves.dev.ritmo.auth.controller;

import br.com.pietroalves.dev.ritmo.auth.dto.AuthResponse;
import br.com.pietroalves.dev.ritmo.auth.dto.ChangePasswordRequest;
import br.com.pietroalves.dev.ritmo.auth.dto.LoginRequest;
import br.com.pietroalves.dev.ritmo.auth.dto.RegisterRequest;
import br.com.pietroalves.dev.ritmo.auth.service.AuthService;
import br.com.pietroalves.dev.ritmo.security.AuthenticatedUser;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirements;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.util.WebUtils;

/** Rotas de autenticação. O refresh token trafega só em cookie httpOnly. */
@RestController
@RequestMapping("/api/v1/auth")
@Tag(name = "Autenticação", description = "Cadastro, login, renovação de sessão e logout")
public class AuthController {

    private final AuthService service;
    private final RefreshCookieFactory cookies;

    public AuthController(AuthService service, RefreshCookieFactory cookies) {
        this.service = service;
        this.cookies = cookies;
    }

    @PostMapping("/register")
    @SecurityRequirements
    @Operation(summary = "Cria uma conta e já abre a sessão")
    public ResponseEntity<AuthResponse> register(@Valid @RequestBody RegisterRequest request) {
        return respond(HttpStatus.CREATED, service.register(request));
    }

    @PostMapping("/login")
    @SecurityRequirements
    @Operation(summary = "Entra com e-mail e senha")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest request) {
        return respond(HttpStatus.OK, service.login(request));
    }

    @PostMapping("/refresh")
    @SecurityRequirements
    @Operation(summary = "Renova o token de acesso usando o cookie de refresh (que é trocado por um novo)")
    public ResponseEntity<AuthResponse> refresh(HttpServletRequest request) {
        return respond(HttpStatus.OK, service.refresh(readRefreshCookie(request)));
    }

    @PostMapping("/logout")
    @SecurityRequirements
    @Operation(summary = "Encerra a sessão deste navegador")
    public ResponseEntity<Void> logout(HttpServletRequest request) {
        service.logout(readRefreshCookie(request));
        return noContentClearingCookie();
    }

    @PostMapping("/logout-all")
    @Operation(summary = "Encerra a sessão em todos os dispositivos")
    public ResponseEntity<Void> logoutAll(@AuthenticationPrincipal AuthenticatedUser user) {
        service.logoutEverywhere(user.id());
        return noContentClearingCookie();
    }

    @PostMapping("/change-password")
    @Operation(summary = "Troca a senha e encerra todas as sessões")
    public ResponseEntity<Void> changePassword(
            @AuthenticationPrincipal AuthenticatedUser user, @Valid @RequestBody ChangePasswordRequest request) {
        service.changePassword(user.id(), request);
        return noContentClearingCookie();
    }

    private ResponseEntity<Void> noContentClearingCookie() {
        return ResponseEntity.noContent()
                .header(HttpHeaders.SET_COOKIE, cookies.clear().toString())
                .build();
    }

    private ResponseEntity<AuthResponse> respond(HttpStatus status, AuthService.Session session) {
        return ResponseEntity.status(status)
                .header(HttpHeaders.SET_COOKIE, cookies.create(session.refreshToken()).toString())
                .header(HttpHeaders.CACHE_CONTROL, "no-store") // resposta com token nunca fica em cache
                .body(session.response());
    }

    private String readRefreshCookie(HttpServletRequest request) {
        Cookie cookie = WebUtils.getCookie(request, cookies.name());
        return cookie == null ? null : cookie.getValue();
    }
}
