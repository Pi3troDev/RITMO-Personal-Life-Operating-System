package br.com.pietroalves.dev.ritmo.google.service;

import static br.com.pietroalves.dev.ritmo.support.TestFixtures.NOW;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import br.com.pietroalves.dev.ritmo.common.ConflictException;
import br.com.pietroalves.dev.ritmo.crypto.TokenCipher;
import br.com.pietroalves.dev.ritmo.google.GoogleTestSupport;
import br.com.pietroalves.dev.ritmo.google.client.GoogleApi;
import br.com.pietroalves.dev.ritmo.google.client.GoogleApi.GoogleAccessToken;
import br.com.pietroalves.dev.ritmo.google.client.GoogleApi.GoogleTokens;
import br.com.pietroalves.dev.ritmo.google.exception.GoogleApiException;
import br.com.pietroalves.dev.ritmo.google.exception.GoogleAuthorizationRevokedException;
import br.com.pietroalves.dev.ritmo.google.model.GoogleConnection;
import br.com.pietroalves.dev.ritmo.google.model.GoogleOAuthState;
import br.com.pietroalves.dev.ritmo.google.repository.GoogleConnectionRepository;
import br.com.pietroalves.dev.ritmo.google.repository.GoogleOAuthStateRepository;
import br.com.pietroalves.dev.ritmo.google.service.GoogleConnectionService.GoogleStatus;
import br.com.pietroalves.dev.ritmo.support.MutableClock;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Duration;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class GoogleConnectionServiceTest {

    @Mock
    GoogleApi google;

    @Mock
    GoogleConnectionRepository connections;

    @Mock
    GoogleOAuthStateRepository states;

    private final TokenCipher cipher = GoogleTestSupport.cipher();
    private final MutableClock clock = new MutableClock(NOW);
    private final UUID userId = UUID.randomUUID();
    private GoogleConnectionService service;

    @BeforeEach
    void setUp() {
        service = new GoogleConnectionService(
                GoogleTestSupport.configured(), google, connections, states, cipher, clock);
    }

    private GoogleConnectionService unconfiguredService() {
        return new GoogleConnectionService(
                GoogleTestSupport.notConfigured(), google, connections, states,
                GoogleTestSupport.cipher(), clock);
    }

    /** Lê os parâmetros da URL de consentimento. */
    private static Map<String, String> params(String url) {
        return Stream.of(URI.create(url).getRawQuery().split("&"))
                .map(pair -> pair.split("=", 2))
                .collect(Collectors.toMap(p -> p[0], p -> java.net.URLDecoder.decode(p[1], StandardCharsets.UTF_8)));
    }

    private static String sha256Hex(String value) throws Exception {
        byte[] bytes = value.getBytes(StandardCharsets.UTF_8);
        return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(bytes));
    }

    /** Faz o passo 1 e devolve o que foi guardado, como se o banco tivesse salvo. */
    private record Started(Map<String, String> params, GoogleOAuthState saved) {}

    private Started start() {
        String url = service.authorizationUrl(userId).url();
        ArgumentCaptor<GoogleOAuthState> captor = ArgumentCaptor.forClass(GoogleOAuthState.class);
        verify(states).save(captor.capture());
        return new Started(params(url), captor.getValue());
    }

    // ───────────────────────────── passo 1: montar a URL ─────────────────────────────

    @Test
    void buildsTheConsentUrlWithEverySecurityParameter() throws Exception {
        Started started = start();
        Map<String, String> p = started.params();

        assertThat(p).containsEntry("client_id", "test-client-id")
                .containsEntry("redirect_uri", "http://localhost:3000/api/v1/integrations/google/callback")
                .containsEntry("response_type", "code")
                .containsEntry("code_challenge_method", "S256")
                .containsEntry("access_type", "offline")
                .containsEntry("prompt", "consent");
        // Menor permissão: só LEITURA da agenda (nada de escrever).
        assertThat(p.get("scope")).contains("calendar.events.readonly").doesNotContain("calendar.events ");
        assertThat(p.get("scope")).doesNotContain("auth/calendar ").doesNotContain("calendar.app");
        assertThat(p.get("state")).hasSizeGreaterThanOrEqualTo(40);
    }

    @Test
    void storesOnlyTheHashOfTheStateAndTheVerifierEncrypted() throws Exception {
        Started started = start();
        GoogleOAuthState saved = started.saved();
        String verifier = cipher.decrypt(saved.getCodeVerifierEnc(), userId.toString());

        assertThat(saved.getStateHash()).isEqualTo(sha256Hex(started.params().get("state")));
        assertThat(saved.getStateHash()).doesNotContain(started.params().get("state"));
        assertThat(saved.getCodeVerifierEnc()).doesNotContain(verifier);
        // O desafio enviado ao Google é o SHA-256 do segredo que só nós temos (PKCE).
        String challenge = Base64.getUrlEncoder().withoutPadding()
                .encodeToString(MessageDigest.getInstance("SHA-256").digest(verifier.getBytes(StandardCharsets.UTF_8)));
        assertThat(started.params().get("code_challenge")).isEqualTo(challenge);
        assertThat(saved.getUserId()).isEqualTo(userId);
        assertThat(saved.getExpiresAt()).isEqualTo(NOW.plus(Duration.ofMinutes(10)));
        verify(states).deleteByUser(userId);
    }

    @Test
    void everyAttemptGetsAFreshStateAndVerifier() {
        String first = params(service.authorizationUrl(userId).url()).get("state");
        String second = params(service.authorizationUrl(userId).url()).get("state");

        assertThat(first).isNotEqualTo(second);
    }

    @Test
    void refusesToStartWhenNotConfigured() {
        assertThatThrownBy(() -> unconfiguredService().authorizationUrl(userId)).isInstanceOf(ConflictException.class);
    }

    // ───────────────────────────── passo 3: concluir ─────────────────────────────

    private void givenPending(Started started) throws Exception {
        String hash = started.saved().getStateHash();
        when(states.findById(hash)).thenReturn(Optional.of(started.saved()));
        when(states.consume(hash)).thenReturn(1);
    }

    @Test
    void connectsStoringTheRefreshTokenEncrypted() throws Exception {
        Started started = start();
        givenPending(started);
        String verifier = cipher.decrypt(started.saved().getCodeVerifierEnc(), userId.toString());
        when(google.exchangeCode("codigo-do-google", verifier))
                .thenReturn(new GoogleTokens("access", "1//refresh-secreto", 3600, "ana@gmail.com"));
        when(connections.findById(userId)).thenReturn(Optional.empty());

        boolean connected = service.connect("codigo-do-google", started.params().get("state"));

        assertThat(connected).isTrue();
        ArgumentCaptor<GoogleConnection> saved = ArgumentCaptor.forClass(GoogleConnection.class);
        verify(connections).save(saved.capture());
        assertThat(saved.getValue().getUserId()).isEqualTo(userId);
        assertThat(saved.getValue().getGoogleEmail()).isEqualTo("ana@gmail.com");
        assertThat(saved.getValue().getRefreshTokenEnc()).doesNotContain("refresh-secreto");
        assertThat(cipher.decrypt(saved.getValue().getRefreshTokenEnc(), userId.toString()))
                .isEqualTo("1//refresh-secreto");
    }

    @Test
    void reconnectingReplacesTheExistingConnection() throws Exception {
        Started started = start();
        givenPending(started);
        GoogleConnection existing = new GoogleConnection(userId, "velho@gmail.com", "antigo", "scope");
        when(connections.findById(userId)).thenReturn(Optional.of(existing));
        when(google.exchangeCode(anyString(), anyString()))
                .thenReturn(new GoogleTokens("a", "novo-refresh", 3600, "novo@gmail.com"));

        assertThat(service.connect("c", started.params().get("state"))).isTrue();

        assertThat(existing.getGoogleEmail()).isEqualTo("novo@gmail.com");
        assertThat(cipher.decrypt(existing.getRefreshTokenEnc(), userId.toString())).isEqualTo("novo-refresh");
    }

    @Test
    void refusesAnUnknownState() {
        when(states.findById(anyString())).thenReturn(Optional.empty());

        assertThat(service.connect("codigo", "state-inventado")).isFalse();
        verify(google, never()).exchangeCode(any(), any());
    }

    @Test
    void aStateCanOnlyBeUsedOnce() throws Exception {
        Started started = start();
        when(states.findById(started.saved().getStateHash())).thenReturn(Optional.of(started.saved()));
        when(states.consume(started.saved().getStateHash())).thenReturn(0); // outro pedido já consumiu

        assertThat(service.connect("codigo", started.params().get("state"))).isFalse();
        verify(google, never()).exchangeCode(any(), any());
    }

    @Test
    void refusesAnExpiredState() throws Exception {
        Started started = start();
        givenPending(started);
        clock.advance(Duration.ofMinutes(11));

        assertThat(service.connect("codigo", started.params().get("state"))).isFalse();
        verify(google, never()).exchangeCode(any(), any());
    }

    @Test
    void aFailureAtGoogleBecomesJustFalse() throws Exception {
        Started started = start();
        givenPending(started);
        when(google.exchangeCode(anyString(), anyString())).thenThrow(new GoogleApiException("boom"));

        assertThat(service.connect("codigo", started.params().get("state"))).isFalse();
        verify(connections, never()).save(any());
    }

    @Test
    void refusesWhenGoogleReturnsNoRefreshToken() throws Exception {
        Started started = start();
        givenPending(started);
        when(google.exchangeCode(anyString(), anyString())).thenReturn(new GoogleTokens("a", null, 3600, "x@y.com"));

        assertThat(service.connect("codigo", started.params().get("state"))).isFalse();
        verify(connections, never()).save(any());
    }

    @Test
    void refusesMissingParametersOrAnUnconfiguredServer() {
        assertThat(service.connect(null, "state")).isFalse();
        assertThat(service.connect("codigo", null)).isFalse();
        assertThat(service.connect(" ", "state")).isFalse();
        assertThat(unconfiguredService().connect("codigo", "state")).isFalse();
        verify(states, never()).findById(any());
    }

    // ───────────────────────────── situação, desconectar, token de acesso ─────────────────────────────

    @Test
    void statusReflectsConfigurationAndConnection() {
        assertThat(unconfiguredService().status(userId)).isEqualTo(new GoogleStatus(false, false, null));

        when(connections.findById(userId)).thenReturn(Optional.empty());
        assertThat(service.status(userId)).isEqualTo(new GoogleStatus(true, false, null));

        when(connections.findById(userId))
                .thenReturn(Optional.of(new GoogleConnection(userId, "ana@gmail.com", "x", "s")));
        assertThat(service.status(userId)).isEqualTo(new GoogleStatus(true, true, "ana@gmail.com"));
    }

    private void givenStored(String encryptedRefresh) {
        GoogleConnection stored = new GoogleConnection(userId, "a@b.com", encryptedRefresh, "s");
        when(connections.findById(userId)).thenReturn(Optional.of(stored));
    }

    @Test
    void disconnectRevokesAtGoogleThenForgetsEverything() {
        String encrypted = cipher.encrypt("o-refresh", userId.toString());
        givenStored(encrypted);

        service.disconnect(userId);

        verify(google).revoke("o-refresh");
        verify(connections).deleteById(userId);
        verify(states).deleteByUser(userId);
    }

    @Test
    void disconnectStillForgetsEvenIfGoogleFailsToRevoke() {
        String encrypted = cipher.encrypt("o-refresh", userId.toString());
        givenStored(encrypted);
        org.mockito.Mockito.doThrow(new GoogleApiException("fora do ar")).when(google).revoke(anyString());

        service.disconnect(userId);

        verify(connections).deleteById(userId);
    }

    @Test
    void disconnectingWithoutAConnectionIsHarmless() {
        when(connections.findById(userId)).thenReturn(Optional.empty());

        service.disconnect(userId);

        verify(google, never()).revoke(any());
    }

    private void givenConnection(String refresh) {
        String encrypted = cipher.encrypt(refresh, userId.toString());
        givenStored(encrypted);
    }

    @Test
    void noConnectionMeansNoAccessToken() {
        when(connections.findById(userId)).thenReturn(Optional.empty());

        assertThat(service.accessTokenFor(userId)).isEmpty();
    }

    @Test
    void theAccessTokenIsCachedUntilItIsAboutToExpire() {
        givenConnection("refresh");
        when(google.refreshAccessToken("refresh")).thenReturn(new GoogleAccessToken("token-1", 3600));

        assertThat(service.accessTokenFor(userId)).contains("token-1");
        assertThat(service.accessTokenFor(userId)).contains("token-1");
        verify(google, times(1)).refreshAccessToken("refresh"); // a 2ª veio do cache

        clock.advance(Duration.ofMinutes(59).plusSeconds(30)); // falta menos que a margem de segurança
        when(google.refreshAccessToken("refresh")).thenReturn(new GoogleAccessToken("token-2", 3600));
        assertThat(service.accessTokenFor(userId)).contains("token-2");
    }

    @Test
    void ifTheUserRevokedAccessTheConnectionIsRemoved() {
        givenConnection("refresh");
        when(google.refreshAccessToken("refresh")).thenThrow(new GoogleAuthorizationRevokedException());

        assertThat(service.accessTokenFor(userId)).isEmpty();

        verify(connections).deleteById(userId);
    }

    @Test
    void otherGoogleFailuresPropagateAndKeepTheConnection() {
        givenConnection("refresh");
        when(google.refreshAccessToken("refresh")).thenThrow(new GoogleApiException("fora do ar"));

        assertThatThrownBy(() -> service.accessTokenFor(userId)).isInstanceOf(GoogleApiException.class);
        verify(connections, never()).deleteById(any());
    }

    @Test
    void purgeDeletesExpiredStates() {
        service.purgeExpiredStates();

        verify(states).deleteExpiredBefore(NOW);
    }
}
