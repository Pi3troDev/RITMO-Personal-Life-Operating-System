package br.com.pietroalves.dev.ritmo.google;

import br.com.pietroalves.dev.ritmo.common.ConflictException;
import br.com.pietroalves.dev.ritmo.google.GoogleApi.GoogleAccessToken;
import br.com.pietroalves.dev.ritmo.google.GoogleApi.GoogleTokens;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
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
 * Conecta e desconecta a conta Google de um usuário (OAuth 2.0, fluxo "authorization code" com PKCE).
 *
 * <p>O caminho, em 4 passos:
 * <ol>
 *   <li>{@link #authorizationUrl}: cria um {@code state} aleatório de uso único e um segredo PKCE e monta
 *       o endereço da tela de consentimento do Google.
 *   <li>O usuário aprova no Google, que o devolve à nossa API com um {@code code} e o mesmo {@code state}.
 *   <li>{@link #connect}: confere e consome o {@code state}, troca o {@code code} pelos tokens e guarda o
 *       refresh token <b>cifrado</b>.
 *   <li>{@link #accessTokenFor}: sempre que precisamos ler a agenda, trocamos o refresh token por um
 *       token de acesso de curta duração (guardado só em memória).
 * </ol>
 */
@Service
public class GoogleConnectionService {

    private static final Logger LOG = LoggerFactory.getLogger(GoogleConnectionService.class);
    private static final String AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
    /** Menor permissão possível: só LER eventos, mais o e-mail para exibir "conectado como…". */
    static final String SCOPE = "openid email https://www.googleapis.com/auth/calendar.events.readonly";
    private static final Duration STATE_TTL = Duration.ofMinutes(10);
    private static final Duration TOKEN_SAFETY_MARGIN = Duration.ofSeconds(60);
    private static final SecureRandom RANDOM = new SecureRandom();

    private final GoogleProperties properties;
    private final GoogleApi google;
    private final GoogleConnectionRepository connections;
    private final GoogleOAuthStateRepository states;
    private final TokenCipher cipher;
    private final Clock clock;
    /** Tokens de acesso (valem ~1 hora). Só em memória: nunca vão para o banco. */
    private final Map<UUID, CachedToken> accessTokens = new ConcurrentHashMap<>();

    public GoogleConnectionService(
            GoogleProperties properties,
            GoogleApi google,
            GoogleConnectionRepository connections,
            GoogleOAuthStateRepository states,
            TokenCipher cipher,
            Clock clock) {
        this.properties = properties;
        this.google = google;
        this.connections = connections;
        this.states = states;
        this.cipher = cipher;
        this.clock = clock;
    }

    /** Situação da integração para o usuário. */
    public GoogleStatus status(UUID userId) {
        if (!properties.configured()) {
            return new GoogleStatus(false, false, null);
        }
        return connections.findById(userId)
                .map(c -> new GoogleStatus(true, true, c.getGoogleEmail()))
                .orElse(new GoogleStatus(true, false, null));
    }

    /** Monta o endereço da tela de consentimento do Google para este usuário. */
    public String authorizationUrl(UUID userId) {
        if (!properties.configured()) {
            throw new ConflictException("A integração com o Google não está configurada neste servidor.");
        }
        String state = randomToken(32);
        String verifier = randomToken(64); // PKCE: 43 a 128 caracteres
        states.deleteByUser(userId); // no máximo uma tentativa pendente por usuário
        states.save(new GoogleOAuthState(
                sha256Hex(state),
                userId,
                cipher.encrypt(verifier, userId.toString()),
                clock.instant().plus(STATE_TTL)));

        return UriComponentsBuilder.fromUriString(AUTH_URL)
                .queryParam("client_id", properties.clientId())
                .queryParam("redirect_uri", properties.redirectUri())
                .queryParam("response_type", "code")
                .queryParam("scope", SCOPE)
                .queryParam("state", state)
                .queryParam("code_challenge", sha256Base64Url(verifier))
                .queryParam("code_challenge_method", "S256")
                // offline + consent: garante que o Google devolva um refresh token.
                .queryParam("access_type", "offline")
                .queryParam("prompt", "consent")
                .build()
                .encode()
                .toUriString();
    }

    /**
     * Conclui a conexão quando o Google devolve o usuário. Qualquer problema vira {@code false}: o usuário
     * recebe uma mensagem genérica e os detalhes (que podem conter dados sensíveis) não vão para a tela.
     *
     * @return {@code true} se conectou
     */
    public boolean connect(String code, String state) {
        if (!properties.configured() || isBlank(code) || isBlank(state)) {
            return false;
        }
        String hash = sha256Hex(state);
        GoogleOAuthState pending = states.findById(hash).orElse(null);
        // consume() é atômico: se duas requisições chegarem juntas com o mesmo state, só uma passa.
        if (pending == null || states.consume(hash) != 1) {
            return false;
        }
        if (pending.getExpiresAt().isBefore(clock.instant())) {
            return false;
        }
        try {
            String verifier = cipher.decrypt(pending.getCodeVerifierEnc(), pending.getUserId().toString());
            GoogleTokens tokens = google.exchangeCode(code, verifier);
            if (isBlank(tokens.refreshToken())) {
                return false;
            }
            save(pending.getUserId(), tokens);
            accessTokens.remove(pending.getUserId());
            return true;
        } catch (RuntimeException e) {
            LOG.warn("Falha ao conectar a conta Google: {}", e.getClass().getSimpleName());
            return false;
        }
    }

    /** Desconecta: avisa o Google (melhor esforço) e apaga a conexão daqui. */
    public void disconnect(UUID userId) {
        connections.findById(userId).ifPresent(connection -> {
            try {
                google.revoke(cipher.decrypt(connection.getRefreshTokenEnc(), userId.toString()));
            } catch (RuntimeException e) {
                LOG.warn("Não foi possível revogar o acesso no Google: {}", e.getClass().getSimpleName());
            }
        });
        forget(userId);
    }

    /**
     * Token de acesso válido para ler a agenda do usuário.
     *
     * @return vazio se o usuário não conectou, ou se ele revogou o acesso no Google (a conexão é removida)
     */
    public Optional<String> accessTokenFor(UUID userId) {
        CachedToken cached = accessTokens.get(userId);
        if (cached != null && cached.expiresAt().isAfter(clock.instant().plus(TOKEN_SAFETY_MARGIN))) {
            return Optional.of(cached.value());
        }
        Optional<GoogleConnection> connection = connections.findById(userId);
        if (connection.isEmpty()) {
            return Optional.empty();
        }
        try {
            String refreshToken = cipher.decrypt(connection.get().getRefreshTokenEnc(), userId.toString());
            GoogleAccessToken fresh = google.refreshAccessToken(refreshToken);
            Instant expiresAt = clock.instant().plusSeconds(fresh.expiresInSeconds());
            accessTokens.put(userId, new CachedToken(fresh.value(), expiresAt));
            return Optional.of(fresh.value());
        } catch (GoogleAuthorizationRevokedException revoked) {
            LOG.info("Acesso ao Google revogado pelo usuário; removendo a conexão.");
            forget(userId);
            return Optional.empty();
        }
    }

    /** Limpeza: tentativas de conexão que ninguém concluiu. */
    @Scheduled(cron = "0 15 * * * *")
    public void purgeExpiredStates() {
        states.deleteExpiredBefore(clock.instant());
    }

    private void save(UUID userId, GoogleTokens tokens) {
        String encrypted = cipher.encrypt(tokens.refreshToken(), userId.toString());
        GoogleConnection connection = connections.findById(userId)
                .orElseGet(() -> new GoogleConnection(userId, tokens.email(), encrypted, SCOPE));
        connection.setGoogleEmail(tokens.email());
        connection.setRefreshTokenEnc(encrypted);
        connection.setScope(SCOPE);
        connections.save(connection);
    }

    private void forget(UUID userId) {
        accessTokens.remove(userId);
        states.deleteByUser(userId);
        connections.deleteById(userId);
    }

    private static boolean isBlank(String value) {
        return value == null || value.isBlank();
    }

    private static String randomToken(int bytes) {
        byte[] raw = new byte[bytes];
        RANDOM.nextBytes(raw);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(raw);
    }

    private static String sha256Hex(String value) {
        return HexFormat.of().formatHex(sha256(value));
    }

    private static String sha256Base64Url(String value) {
        return Base64.getUrlEncoder().withoutPadding().encodeToString(sha256(value));
    }

    private static byte[] sha256(String value) {
        try {
            return MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 indisponível", e);
        }
    }

    private record CachedToken(String value, Instant expiresAt) {}

    /**
     * Situação da integração.
     *
     * @param configured o servidor tem credenciais do Google
     * @param connected  este usuário conectou
     * @param email      conta Google conectada
     */
    public record GoogleStatus(boolean configured, boolean connected, String email) {}
}
