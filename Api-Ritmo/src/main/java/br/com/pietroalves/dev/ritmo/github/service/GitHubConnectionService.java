package br.com.pietroalves.dev.ritmo.github.service;

import br.com.pietroalves.dev.ritmo.common.ConflictException;
import br.com.pietroalves.dev.ritmo.crypto.OAuthSecrets;
import br.com.pietroalves.dev.ritmo.crypto.TokenCipher;
import br.com.pietroalves.dev.ritmo.github.client.GitHubApi;
import br.com.pietroalves.dev.ritmo.github.client.GitHubApi.GitHubTokens;
import br.com.pietroalves.dev.ritmo.github.config.GitHubProperties;
import br.com.pietroalves.dev.ritmo.github.exception.GitHubAuthorizationRevokedException;
import br.com.pietroalves.dev.ritmo.github.model.GitHubConnection;
import br.com.pietroalves.dev.ritmo.github.model.GitHubOAuthState;
import br.com.pietroalves.dev.ritmo.github.repository.GitHubConnectionRepository;
import br.com.pietroalves.dev.ritmo.github.repository.GitHubOAuthStateRepository;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.web.util.UriComponentsBuilder;

/**
 * Conecta e desconecta a conta GitHub de um usuário (GitHub App, fluxo "authorization code" com PKCE).
 *
 * <p>As permissões não vêm daqui (não há "scope"): são as do GitHub App, só de leitura, e valem apenas para
 * os repositórios em que o usuário instalou o app.
 *
 * <p>O GitHub troca o refresh token a cada renovação e invalida o anterior. Por isso a renovação é feita uma
 * de cada vez por usuário: duas em paralelo gastariam o mesmo token e a segunda derrubaria a conexão. (Vale
 * para uma instância da API, que é como o RITMO roda.)
 */
@Service
public class GitHubConnectionService {

    private static final Logger LOG = LoggerFactory.getLogger(GitHubConnectionService.class);
    private static final String AUTH_URL = "https://github.com/login/oauth/authorize";
    private static final Duration STATE_TTL = Duration.ofMinutes(10);
    private static final Duration TOKEN_SAFETY_MARGIN = Duration.ofSeconds(60);

    private final GitHubProperties properties;
    private final GitHubApi github;
    private final GitHubConnectionRepository connections;
    private final GitHubOAuthStateRepository states;
    private final TokenCipher cipher;
    private final Clock clock;
    private final Map<UUID, Object> refreshLocks = new ConcurrentHashMap<>();

    public GitHubConnectionService(
            GitHubProperties properties,
            GitHubApi github,
            GitHubConnectionRepository connections,
            GitHubOAuthStateRepository states,
            TokenCipher cipher,
            Clock clock) {
        this.properties = properties;
        this.github = github;
        this.connections = connections;
        this.states = states;
        this.cipher = cipher;
        this.clock = clock;
    }

    /** Situação da integração para o usuário. */
    public GitHubStatus status(UUID userId) {
        if (!properties.configured()) {
            return new GitHubStatus(false, false, null, null);
        }
        String login = connections.findById(userId).map(GitHubConnection::getLogin).orElse(null);
        return new GitHubStatus(true, login != null, login, properties.installUrl());
    }

    /** Monta o endereço da tela de autorização do GitHub para este usuário. */
    public Authorization authorizationUrl(UUID userId) {
        if (!properties.configured()) {
            throw new ConflictException("A integração com o GitHub não está configurada neste servidor.");
        }
        String state = OAuthSecrets.randomToken(32);
        String verifier = OAuthSecrets.randomToken(64); // PKCE: 43 a 128 caracteres
        states.deleteByUser(userId); // no máximo uma tentativa pendente por usuário
        states.save(new GitHubOAuthState(
                OAuthSecrets.sha256Hex(state),
                userId,
                cipher.encrypt(verifier, userId.toString()),
                clock.instant().plus(STATE_TTL)));

        String url = UriComponentsBuilder.fromUriString(AUTH_URL)
                .queryParam("client_id", properties.clientId())
                .queryParam("redirect_uri", properties.redirectUri())
                .queryParam("state", state)
                .queryParam("code_challenge", OAuthSecrets.pkceChallenge(verifier))
                .queryParam("code_challenge_method", "S256")
                .build()
                .encode()
                .toUriString();
        return new Authorization(url, state);
    }

    /**
     * Conclui a conexão quando o GitHub devolve o usuário. Qualquer problema vira {@code false}: os detalhes
     * (que podem conter dados sensíveis) não vão para a tela.
     *
     * @return {@code true} se conectou
     */
    public boolean connect(String code, String state) {
        if (!properties.configured() || isBlank(code) || isBlank(state)) {
            return false;
        }
        String hash = OAuthSecrets.sha256Hex(state);
        GitHubOAuthState pending = states.findById(hash).orElse(null);
        // consume() é atômico: se duas requisições chegarem juntas com o mesmo state, só uma passa.
        if (pending == null || states.consume(hash) != 1) {
            return false;
        }
        if (pending.getExpiresAt().isBefore(clock.instant())) {
            return false;
        }
        try {
            UUID userId = pending.getUserId();
            String verifier = cipher.decrypt(pending.getCodeVerifierEnc(), userId.toString());
            GitHubTokens tokens = github.exchangeCode(code, verifier);
            GitHubConnection connection =
                    connections.findById(userId).orElseGet(() -> new GitHubConnection(userId));
            connection.rename(github.login(tokens.accessToken()));
            store(connection, tokens);
            return true;
        } catch (RuntimeException e) {
            LOG.warn("Falha ao conectar a conta GitHub: {}", e.getClass().getSimpleName());
            return false;
        }
    }

    /** Desconecta: revoga o acesso no GitHub (melhor esforço) e apaga a conexão daqui. */
    public void disconnect(UUID userId) {
        try {
            accessTokenFor(userId).ifPresent(github::revoke);
        } catch (RuntimeException e) {
            LOG.warn("Não foi possível revogar o acesso no GitHub: {}", e.getClass().getSimpleName());
        }
        forget(userId);
    }

    /**
     * Token de acesso válido, renovando se preciso.
     *
     * @return vazio se o usuário não conectou ou se o acesso deixou de valer (a conexão é removida)
     */
    public Optional<String> accessTokenFor(UUID userId) {
        Optional<GitHubConnection> current = connections.findById(userId);
        if (current.isEmpty()) {
            return Optional.empty();
        }
        if (stillValid(current.get())) {
            return Optional.of(accessTokenOf(current.get()));
        }
        synchronized (refreshLocks.computeIfAbsent(userId, id -> new Object())) {
            return refresh(userId);
        }
    }

    /** Apaga a conexão (usuário desconectou ou o GitHub recusou o token). */
    public void forget(UUID userId) {
        states.deleteByUser(userId);
        connections.deleteById(userId);
    }

    /** Limpeza: tentativas de conexão que ninguém concluiu. */
    @Scheduled(cron = "0 20 * * * *")
    public void purgeExpiredStates() {
        states.deleteExpiredBefore(clock.instant());
    }

    private Optional<String> refresh(UUID userId) {
        // Relê dentro do bloqueio: outra requisição pode ter acabado de renovar.
        GitHubConnection connection = connections.findById(userId).orElse(null);
        if (connection == null) {
            return Optional.empty();
        }
        if (stillValid(connection)) {
            return Optional.of(accessTokenOf(connection));
        }
        if (connection.getRefreshTokenEnc() == null) {
            forget(userId);
            return Optional.empty();
        }
        try {
            GitHubTokens fresh =
                    github.refresh(cipher.decrypt(connection.getRefreshTokenEnc(), refreshAad(userId)));
            store(connection, fresh);
            return Optional.of(fresh.accessToken());
        } catch (GitHubAuthorizationRevokedException revoked) {
            LOG.info("Acesso ao GitHub não vale mais; removendo a conexão.");
            forget(userId);
            return Optional.empty();
        }
    }

    private void store(GitHubConnection connection, GitHubTokens tokens) {
        UUID userId = connection.getUserId();
        connection.replaceTokens(
                cipher.encrypt(tokens.accessToken(), accessAad(userId)),
                tokens.expiresInSeconds() == null ? null : clock.instant().plusSeconds(tokens.expiresInSeconds()),
                tokens.refreshToken() == null ? null : cipher.encrypt(tokens.refreshToken(), refreshAad(userId)));
        connections.save(connection);
    }

    private boolean stillValid(GitHubConnection connection) {
        Instant expiresAt = connection.getAccessExpiresAt();
        return expiresAt == null || expiresAt.isAfter(clock.instant().plus(TOKEN_SAFETY_MARGIN));
    }

    private String accessTokenOf(GitHubConnection connection) {
        return cipher.decrypt(connection.getAccessTokenEnc(), accessAad(connection.getUserId()));
    }

    // O AAD amarra cada texto cifrado ao dono e ao tipo: um token não serve no lugar do outro.
    private static String accessAad(UUID userId) {
        return userId + ":access";
    }

    private static String refreshAad(UUID userId) {
        return userId + ":refresh";
    }

    private static boolean isBlank(String value) {
        return value == null || value.isBlank();
    }

    /**
     * @param url   tela de autorização do GitHub
     * @param state valor de uso único, que o controller também guarda num cookie
     */
    public record Authorization(String url, String state) {}

    /**
     * @param configured o servidor tem um GitHub App
     * @param connected  este usuário conectou
     * @param login      nome de usuário no GitHub
     * @param installUrl onde escolher os repositórios que o app pode ler
     */
    public record GitHubStatus(boolean configured, boolean connected, String login, String installUrl) {}
}
