package br.com.pietroalves.dev.ritmo.github.controller;

import br.com.pietroalves.dev.ritmo.github.config.GitHubProperties;
import br.com.pietroalves.dev.ritmo.github.dto.ProjectActivity;
import br.com.pietroalves.dev.ritmo.github.service.GitHubActivityService;
import br.com.pietroalves.dev.ritmo.github.service.GitHubConnectionService;
import br.com.pietroalves.dev.ritmo.github.service.GitHubConnectionService.Authorization;
import br.com.pietroalves.dev.ritmo.github.service.GitHubConnectionService.GitHubStatus;
import br.com.pietroalves.dev.ritmo.security.AuthenticatedUser;
import br.com.pietroalves.dev.ritmo.security.OAuthBinding;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.net.URI;
import java.util.UUID;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.util.UriComponentsBuilder;

/** Conexão com o GitHub e atividade dos repositórios. O {@code /callback} é a única rota pública. */
@RestController
@Tag(name = "GitHub", description = "Ligar projetos a repositórios do GitHub (somente leitura)")
public class GitHubController {

    private static final String COOKIE = "ritmo_oauth_github";
    private static final String BASE = "/api/v1/integrations/github";

    private final GitHubConnectionService connections;
    private final GitHubActivityService activity;
    private final GitHubProperties properties;

    public GitHubController(
            GitHubConnectionService connections, GitHubActivityService activity, GitHubProperties properties) {
        this.connections = connections;
        this.activity = activity;
        this.properties = properties;
    }

    @GetMapping(BASE)
    @Operation(summary = "Situação da conexão com o GitHub")
    public GitHubStatus status(@AuthenticationPrincipal AuthenticatedUser user) {
        return connections.status(user.id());
    }

    @PostMapping(BASE + "/authorize")
    @Operation(summary = "Devolve o endereço da tela de autorização do GitHub; o front redireciona para ele")
    public ResponseEntity<AuthorizationUrlResponse> authorize(@AuthenticationPrincipal AuthenticatedUser user) {
        Authorization authorization = connections.authorizationUrl(user.id());
        String cookie = OAuthBinding.cookie(COOKIE, authorization.state(), properties.redirectUri()).toString();
        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, cookie)
                .body(new AuthorizationUrlResponse(authorization.url()));
    }

    /**
     * Para onde o GitHub devolve o usuário. Sem token: o usuário vem do {@code state}, conferido com o cookie
     * (veja {@link OAuthBinding}). O destino é fixo pela configuração: nada da URL é refletido.
     */
    @GetMapping(BASE + "/callback")
    @Operation(summary = "Retorno do GitHub (uso interno do fluxo OAuth)")
    public ResponseEntity<Void> callback(
            @RequestParam(required = false) String code,
            @RequestParam(required = false) String state,
            @RequestParam(required = false) String error,
            @CookieValue(name = COOKIE, required = false) String bound) {
        boolean connected = error == null && OAuthBinding.matches(bound, state) && connections.connect(code, state);
        URI destination = UriComponentsBuilder.fromUriString(properties.frontendUrl())
                .path("/projetos")
                .queryParam("github", connected ? "conectado" : "erro")
                .build()
                .toUri();
        return ResponseEntity.status(HttpStatus.FOUND)
                .header(HttpHeaders.LOCATION, destination.toString())
                .header(HttpHeaders.SET_COOKIE, OAuthBinding.clear(COOKIE, properties.redirectUri()).toString())
                .cacheControl(CacheControl.noStore())
                .build();
    }

    @DeleteMapping(BASE)
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Desconecta o GitHub (revoga o acesso e apaga os tokens)")
    public void disconnect(@AuthenticationPrincipal AuthenticatedUser user) {
        connections.disconnect(user.id());
    }

    @GetMapping("/api/v1/projects/{projectId}/github")
    @Operation(summary = "Commits, pull requests, issues e última execução do repositório do projeto")
    public ProjectActivity activity(
            @AuthenticationPrincipal AuthenticatedUser user, @PathVariable UUID projectId) {
        return activity.activity(user.id(), projectId);
    }

    /**
     * @param url endereço da tela de autorização do GitHub
     */
    public record AuthorizationUrlResponse(String url) {}
}
