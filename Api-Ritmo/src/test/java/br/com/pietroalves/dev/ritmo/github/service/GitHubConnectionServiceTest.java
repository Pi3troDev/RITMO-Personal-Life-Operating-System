package br.com.pietroalves.dev.ritmo.github.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import br.com.pietroalves.dev.ritmo.common.ConflictException;
import br.com.pietroalves.dev.ritmo.crypto.TokenCipher;
import br.com.pietroalves.dev.ritmo.github.GitHubTestSupport;
import br.com.pietroalves.dev.ritmo.github.client.GitHubApi;
import br.com.pietroalves.dev.ritmo.github.client.GitHubApi.GitHubTokens;
import br.com.pietroalves.dev.ritmo.github.config.GitHubProperties;
import br.com.pietroalves.dev.ritmo.github.exception.GitHubApiException;
import br.com.pietroalves.dev.ritmo.github.exception.GitHubAuthorizationRevokedException;
import br.com.pietroalves.dev.ritmo.github.model.GitHubConnection;
import br.com.pietroalves.dev.ritmo.github.model.GitHubOAuthState;
import br.com.pietroalves.dev.ritmo.github.repository.GitHubConnectionRepository;
import br.com.pietroalves.dev.ritmo.github.repository.GitHubOAuthStateRepository;
import br.com.pietroalves.dev.ritmo.support.MutableClock;
import java.time.Duration;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

/** Validade e renovação dos tokens. O fluxo completo está em {@code GitHubApiIT}. */
@ExtendWith(MockitoExtension.class)
class GitHubConnectionServiceTest {

    private static final Instant NOW = Instant.parse("2026-12-01T12:00:00Z");

    @Mock
    GitHubApi github;

    @Mock
    GitHubConnectionRepository connections;

    @Mock
    GitHubOAuthStateRepository states;

    private final TokenCipher cipher = GitHubTestSupport.cipher();
    private final MutableClock clock = new MutableClock(NOW);
    private final UUID userId = UUID.randomUUID();
    private GitHubConnectionService service;

    @BeforeEach
    void setUp() {
        service = service(GitHubTestSupport.configured());
    }

    private GitHubConnectionService service(GitHubProperties properties) {
        return new GitHubConnectionService(properties, github, connections, states, cipher, clock);
    }

    private GitHubConnection stored(Instant expiresAt, String refreshToken) {
        GitHubConnection connection = new GitHubConnection(userId);
        connection.rename("ana");
        connection.replaceTokens(
                cipher.encrypt("ghu_atual", userId + ":access"),
                expiresAt,
                refreshToken == null ? null : cipher.encrypt(refreshToken, userId + ":refresh"));
        when(connections.findById(userId)).thenReturn(Optional.of(connection));
        return connection;
    }

    @Test
    void usesTheStoredTokenWhileItIsValid() {
        stored(NOW.plusSeconds(3600), "ghr_1");

        assertThat(service.accessTokenFor(userId)).contains("ghu_atual");
        verify(github, never()).refresh(anyString());
    }

    @Test
    void aTokenWithoutExpiryNeverNeedsRefreshing() {
        stored(null, null);
        clock.advance(Duration.ofDays(1000));

        assertThat(service.accessTokenFor(userId)).contains("ghu_atual");
    }

    @Test
    void refreshesAnExpiredTokenAndKeepsTheRotatedRefreshToken() {
        GitHubConnection connection = stored(NOW.plusSeconds(30), "ghr_1"); // dentro da margem de 60s
        when(github.refresh("ghr_1")).thenReturn(new GitHubTokens("ghu_novo", 28800L, "ghr_2"));

        assertThat(service.accessTokenFor(userId)).contains("ghu_novo");

        assertThat(cipher.decrypt(connection.getRefreshTokenEnc(), userId + ":refresh")).isEqualTo("ghr_2");
        assertThat(connection.getAccessTokenEnc()).doesNotContain("ghu_novo");
        verify(connections).save(connection);
        // A segunda leitura já encontra o token renovado.
        assertThat(service.accessTokenFor(userId)).contains("ghu_novo");
        verify(github).refresh(anyString());
    }

    @Test
    void forgetsTheConnectionWhenTheRefreshTokenIsRefused() {
        stored(NOW.minusSeconds(1), "ghr_1");
        when(github.refresh("ghr_1")).thenThrow(new GitHubAuthorizationRevokedException());

        assertThat(service.accessTokenFor(userId)).isEmpty();
        verify(connections).deleteById(userId);
    }

    @Test
    void forgetsAnExpiredConnectionThatCannotBeRefreshed() {
        stored(NOW.minusSeconds(1), null);

        assertThat(service.accessTokenFor(userId)).isEmpty();
        verify(connections).deleteById(userId);
    }

    @Test
    void aTemporaryFailureKeepsTheConnection() {
        stored(NOW.minusSeconds(1), "ghr_1");
        when(github.refresh("ghr_1")).thenThrow(new GitHubApiException("fora do ar", 500));

        assertThatThrownBy(() -> service.accessTokenFor(userId)).isInstanceOf(GitHubApiException.class);
        verify(connections, never()).deleteById(any());

        service.disconnect(userId); // desconectar continua funcionando mesmo com o GitHub fora do ar
        verify(connections).deleteById(userId);
    }

    @Test
    void anUnconfiguredServerOffersNothing() {
        GitHubConnectionService off = service(GitHubTestSupport.notConfigured());

        assertThat(off.status(userId).configured()).isFalse();
        assertThat(off.connect("code", "state")).isFalse();
        assertThatThrownBy(() -> off.authorizationUrl(userId)).isInstanceOf(ConflictException.class);
    }

    @Test
    void asksForNoScopeAndSendsPkce() {
        String url = service.authorizationUrl(userId).url();

        assertThat(url)
                .startsWith("https://github.com/login/oauth/authorize?")
                .contains("client_id=test-client-id", "code_challenge_method=S256", "code_challenge=")
                .doesNotContain("scope=")
                .doesNotContain("test-client-secret");
    }

    @Test
    void anExpiredAttemptIsRefused() {
        GitHubOAuthState pending = new GitHubOAuthState("h", userId, "x", NOW.minusSeconds(1));
        when(states.findById(anyString())).thenReturn(Optional.of(pending));
        when(states.consume(anyString())).thenReturn(1);

        assertThat(service.connect("code", "state")).isFalse();
        verify(github, never()).exchangeCode(anyString(), anyString());
    }

    @Test
    void purgesAbandonedAttempts() {
        service.purgeExpiredStates();

        verify(states).deleteExpiredBefore(NOW);
    }
}
