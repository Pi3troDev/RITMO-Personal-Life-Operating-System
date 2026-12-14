package br.com.pietroalves.dev.ritmo.google.controller;

import br.com.pietroalves.dev.ritmo.google.config.GoogleProperties;
import br.com.pietroalves.dev.ritmo.google.service.GoogleConnectionService;
import br.com.pietroalves.dev.ritmo.google.service.GoogleConnectionService.Authorization;
import br.com.pietroalves.dev.ritmo.google.service.GoogleConnectionService.GoogleStatus;
import br.com.pietroalves.dev.ritmo.security.AuthenticatedUser;
import br.com.pietroalves.dev.ritmo.security.OAuthBinding;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.net.URI;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.util.UriComponentsBuilder;

/** Conexão com o Google Calendar. O {@code /callback} é a porta de volta do Google (única rota pública). */
@RestController
@RequestMapping("/api/v1/integrations/google")
@Tag(name = "Google Calendar", description = "Conectar a Agenda ao Google Calendar (somente leitura)")
public class GoogleController {

    private static final String COOKIE = "ritmo_oauth_google";

    private final GoogleConnectionService service;
    private final GoogleProperties properties;

    public GoogleController(GoogleConnectionService service, GoogleProperties properties) {
        this.service = service;
        this.properties = properties;
    }

    @GetMapping
    @Operation(summary = "Situação da conexão com o Google")
    public GoogleStatus status(@AuthenticationPrincipal AuthenticatedUser user) {
        return service.status(user.id());
    }

    @PostMapping("/authorize")
    @Operation(summary = "Devolve o endereço da tela de consentimento do Google; o front redireciona para ele")
    public ResponseEntity<AuthorizationUrlResponse> authorize(@AuthenticationPrincipal AuthenticatedUser user) {
        Authorization authorization = service.authorizationUrl(user.id());
        String cookie = OAuthBinding.cookie(COOKIE, authorization.state(), properties.redirectUri()).toString();
        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, cookie)
                .body(new AuthorizationUrlResponse(authorization.url()));
    }

    /**
     * Para onde o Google devolve o usuário. Não tem token (é uma navegação do navegador), então quem é o
     * usuário vem do {@code state} de uso único, conferido com o cookie (veja {@link OAuthBinding}).
     * Responde sempre com um redirecionamento ao front, para um
     * endereço fixo da configuração: nada do que chega pela URL é refletido de volta (sem "open redirect").
     */
    @GetMapping("/callback")
    @Operation(summary = "Retorno do Google (uso interno do fluxo OAuth)")
    public ResponseEntity<Void> callback(
            @RequestParam(required = false) String code,
            @RequestParam(required = false) String state,
            @RequestParam(required = false) String error,
            @CookieValue(name = COOKIE, required = false) String bound) {
        boolean connected = error == null && OAuthBinding.matches(bound, state) && service.connect(code, state);
        URI destination = UriComponentsBuilder.fromUriString(properties.frontendUrl())
                .path("/agenda")
                .queryParam("google", connected ? "conectado" : "erro")
                .build()
                .toUri();
        return ResponseEntity.status(HttpStatus.FOUND)
                .header(HttpHeaders.LOCATION, destination.toString())
                .header(HttpHeaders.SET_COOKIE, OAuthBinding.clear(COOKIE, properties.redirectUri()).toString())
                .cacheControl(CacheControl.noStore())
                .build();
    }

    @DeleteMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Desconecta o Google (revoga o acesso e apaga o token)")
    public void disconnect(@AuthenticationPrincipal AuthenticatedUser user) {
        service.disconnect(user.id());
    }

    /**
     * @param url endereço da tela de consentimento do Google
     */
    public record AuthorizationUrlResponse(String url) {}
}
