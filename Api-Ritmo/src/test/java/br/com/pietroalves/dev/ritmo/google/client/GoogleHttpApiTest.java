package br.com.pietroalves.dev.ritmo.google.client;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import br.com.pietroalves.dev.ritmo.crypto.EncryptionProperties;
import br.com.pietroalves.dev.ritmo.google.GoogleTestSupport;
import br.com.pietroalves.dev.ritmo.google.client.GoogleApi.GoogleAccessToken;
import br.com.pietroalves.dev.ritmo.google.client.GoogleApi.GoogleTokens;
import br.com.pietroalves.dev.ritmo.google.config.GoogleConfig;
import br.com.pietroalves.dev.ritmo.google.dto.GoogleEvent;
import br.com.pietroalves.dev.ritmo.google.exception.GoogleApiException;
import br.com.pietroalves.dev.ritmo.google.exception.GoogleAuthorizationRevokedException;
import com.nimbusds.jwt.JWTClaimsSet;
import com.nimbusds.jwt.PlainJWT;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import java.io.IOException;
import java.net.InetSocketAddress;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.function.Function;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

/** Testa o adaptador HTTP contra um servidor local que imita o Google (sem internet, sem credenciais). */
class GoogleHttpApiTest {

    private static final ZoneId SAO_PAULO = ZoneId.of("America/Sao_Paulo");

    /** O que o "Google" recebeu. */
    private record Received(
            String method, String path, Map<String, String> query, String auth, Map<String, String> form) {}

    private HttpServer server;
    private final List<Received> received = new CopyOnWriteArrayList<>();
    private GoogleHttpApi api;

    private int status = 200;
    private Function<Received, String> body = r -> "{}";

    @BeforeEach
    void startFakeGoogle() throws IOException {
        server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/", this::handle);
        server.start();
        String base = "http://127.0.0.1:" + server.getAddress().getPort();
        api = new GoogleHttpApi(
                GoogleTestSupport.configured(),
                new GoogleHttpApi.Endpoints(base + "/token", base + "/revoke", base + "/events"));
    }

    @AfterEach
    void stopFakeGoogle() {
        server.stop(0);
    }

    private void handle(HttpExchange exchange) throws IOException {
        String raw = new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8);
        Received request = new Received(
                exchange.getRequestMethod(),
                exchange.getRequestURI().getPath(),
                parse(exchange.getRequestURI().getRawQuery()),
                exchange.getRequestHeaders().getFirst("Authorization"),
                parse(raw));
        received.add(request);
        byte[] response = body.apply(request).getBytes(StandardCharsets.UTF_8);
        exchange.getResponseHeaders().add("Content-Type", "application/json");
        exchange.sendResponseHeaders(status, response.length == 0 ? -1 : response.length);
        if (response.length > 0) {
            exchange.getResponseBody().write(response);
        }
        exchange.close();
    }

    private static Map<String, String> parse(String encoded) {
        if (encoded == null || encoded.isBlank()) {
            return Map.of();
        }
        return Stream.of(encoded.split("&")).map(p -> p.split("=", 2)).filter(p -> p.length == 2)
                .collect(Collectors.toMap(p -> p[0], p -> decode(p[1]), (a, b) -> b));
    }

    private static String decode(String value) {
        return URLDecoder.decode(value, StandardCharsets.UTF_8);
    }

    private static String idToken(String email) {
        return new PlainJWT(new JWTClaimsSet.Builder().claim("email", email).build()).serialize();
    }

    // ───────────────────────────── troca de código e refresh ─────────────────────────────

    @Test
    void exchangesTheCodeSendingTheRightFormAndReadsTheTokens() {
        body = r -> """
                {"access_token":"AT","refresh_token":"RT","expires_in":3599,"scope":"x","token_type":"Bearer",
                 "id_token":"%s","campo_novo_do_google":true}""".formatted(idToken("ana@gmail.com"));

        GoogleTokens tokens = api.exchangeCode("o-codigo", "o-verifier");

        assertThat(tokens.accessToken()).isEqualTo("AT");
        assertThat(tokens.refreshToken()).isEqualTo("RT");
        assertThat(tokens.expiresInSeconds()).isEqualTo(3599);
        assertThat(tokens.email()).isEqualTo("ana@gmail.com");
        Received sent = received.get(0);
        assertThat(sent.method()).isEqualTo("POST");
        assertThat(sent.form()).containsEntry("grant_type", "authorization_code")
                .containsEntry("code", "o-codigo")
                .containsEntry("code_verifier", "o-verifier")
                .containsEntry("client_id", "test-client-id")
                .containsEntry("client_secret", "test-client-secret")
                .containsEntry("redirect_uri", "http://localhost:3000/api/v1/integrations/google/callback");
    }

    @Test
    void aMissingOrBrokenIdTokenJustMeansNoEmail() {
        body = r -> "{\"access_token\":\"AT\",\"refresh_token\":\"RT\",\"expires_in\":60}";
        assertThat(api.exchangeCode("c", "v").email()).isNull();

        body = r -> "{\"access_token\":\"AT\",\"refresh_token\":\"RT\",\"expires_in\":60,\"id_token\":\"lixo\"}";
        assertThat(api.exchangeCode("c", "v").email()).isNull();
    }

    @Test
    void refreshesTheAccessToken() {
        body = r -> "{\"access_token\":\"NOVO\",\"expires_in\":3600}";

        GoogleAccessToken token = api.refreshAccessToken("o-refresh");

        assertThat(token.value()).isEqualTo("NOVO");
        assertThat(token.expiresInSeconds()).isEqualTo(3600);
        assertThat(received.get(0).form()).containsEntry("grant_type", "refresh_token")
                .containsEntry("refresh_token", "o-refresh");
    }

    @Test
    void invalidGrantMeansTheUserRevokedAccess() {
        status = 400;
        body = r -> "{\"error\":\"invalid_grant\",\"error_description\":\"Token has been expired or revoked.\"}";

        assertThatThrownBy(() -> api.refreshAccessToken("velho"))
                .isInstanceOf(GoogleAuthorizationRevokedException.class);
    }

    @Test
    void otherErrorsBecomeAGenericExceptionThatNeverLeaksSecrets() {
        status = 500;
        body = r -> "{\"error\":\"backend_error\"}";

        assertThatThrownBy(() -> api.exchangeCode("codigo-secreto", "verifier-secreto"))
                .isInstanceOf(GoogleApiException.class)
                .isNotInstanceOf(GoogleAuthorizationRevokedException.class)
                .hasMessageContaining("500")
                .hasMessageNotContaining("codigo-secreto")
                .hasMessageNotContaining("test-client-secret");
    }

    @Test
    void aBadRequestThatIsNotInvalidGrantIsAnOrdinaryFailure() {
        status = 400;
        body = r -> "{\"error\":\"invalid_client\"}";

        assertThatThrownBy(() -> api.exchangeCode("c", "v"))
                .isInstanceOf(GoogleApiException.class)
                .isNotInstanceOf(GoogleAuthorizationRevokedException.class);
    }

    @Test
    void aResponseWithoutAnAccessTokenIsRejected() {
        body = r -> "{}";

        assertThatThrownBy(() -> api.refreshAccessToken("x")).isInstanceOf(GoogleApiException.class);
    }

    @Test
    void anUnreachableGoogleIsAGoogleApiException() {
        server.stop(0);

        assertThatThrownBy(() -> api.refreshAccessToken("x")).isInstanceOf(GoogleApiException.class);
        assertThatThrownBy(() -> api.listEvents("t", Instant.now(), Instant.now(), SAO_PAULO))
                .isInstanceOf(GoogleApiException.class);
    }

    // ───────────────────────────── eventos ─────────────────────────────

    private static final Instant FROM = Instant.parse("2026-12-07T03:00:00Z");
    private static final Instant TO = Instant.parse("2026-12-14T03:00:00Z");

    @Test
    void readsEventsAcrossPagesAndSendsTheMinimalRequest() {
        List<String> pagesServed = new ArrayList<>();
        body = r -> {
            if (r.query().get("pageToken") == null) {
                pagesServed.add("1");
                return """
                        {"items":[
                          {"id":"a","status":"confirmed","summary":"Dentista","location":"Clínica Sorriso",
                           "start":{"dateTime":"2026-12-09T09:00:00-03:00"},
                           "end":{"dateTime":"2026-12-09T10:00:00-03:00"}},
                          {"id":"b","status":"confirmed","summary":"Feriado",
                           "start":{"date":"2026-12-10"},"end":{"date":"2026-12-11"}}
                        ],"nextPageToken":"PAGINA2"}""";
            }
            pagesServed.add("2");
            return """
                    {"items":[{"id":"c","summary":"Reunião",
                      "start":{"dateTime":"2026-12-12T14:00:00Z"},"end":{"dateTime":"2026-12-12T15:00:00Z"}}]}""";
        };

        List<GoogleEvent> events = api.listEvents("TOKEN", FROM, TO, SAO_PAULO);

        assertThat(pagesServed).containsExactly("1", "2");
        assertThat(events).extracting(GoogleEvent::id).containsExactly("a", "b", "c");
        GoogleEvent timed = events.get(0);
        assertThat(timed.title()).isEqualTo("Dentista");
        assertThat(timed.location()).isEqualTo("Clínica Sorriso");
        assertThat(timed.allDay()).isFalse();
        assertThat(timed.start()).isEqualTo(Instant.parse("2026-12-09T12:00:00Z")); // 09:00 em UTC-3
        GoogleEvent allDay = events.get(1);
        assertThat(allDay.allDay()).isTrue();
        // Dia inteiro começa à meia-noite DO FUSO do usuário (00:00 em São Paulo = 03:00Z).
        assertThat(allDay.start()).isEqualTo(Instant.parse("2026-12-10T03:00:00Z"));
        assertThat(allDay.end()).isEqualTo(Instant.parse("2026-12-11T03:00:00Z"));

        Received first = received.get(0);
        assertThat(first.method()).isEqualTo("GET");
        assertThat(first.auth()).isEqualTo("Bearer TOKEN");
        assertThat(first.query()).containsEntry("singleEvents", "true")
                .containsEntry("timeMin", FROM.toString())
                .containsEntry("timeMax", TO.toString());
        // Minimização de dados: só os campos necessários, sem convidados nem descrição.
        assertThat(first.query().get("fields"))
                .contains("summary").doesNotContain("attendees").doesNotContain("description");
    }

    @Test
    void skipsCancelledAndMalformedEventsWithoutFailingTheWholeAgenda() {
        body = r -> """
                {"items":[
                  {"id":"x","status":"cancelled","summary":"Cancelado",
                   "start":{"dateTime":"2026-12-09T09:00:00Z"},"end":{"dateTime":"2026-12-09T10:00:00Z"}},
                  {"id":"y","summary":"Sem fim","start":{"dateTime":"2026-12-09T09:00:00Z"}},
                  {"id":"z","summary":"Data quebrada","start":{"dateTime":"ontem"},"end":{"dateTime":"hoje"}},
                  {"id":"w","summary":"Termina antes","start":{"dateTime":"2026-12-09T10:00:00Z"},
                   "end":{"dateTime":"2026-12-09T09:00:00Z"}},
                  {"summary":"Sem id","start":{"dateTime":"2026-12-09T09:00:00Z"},
                   "end":{"dateTime":"2026-12-09T10:00:00Z"}},
                  {"id":"ok","start":{"dateTime":"2026-12-09T09:00:00Z"},"end":{"dateTime":"2026-12-09T10:00:00Z"}}
                ]}""";

        List<GoogleEvent> events = api.listEvents("T", FROM, TO, SAO_PAULO);

        assertThat(events).hasSize(1);
        assertThat(events.get(0).title()).isEqualTo("(sem título)");
    }

    @Test
    void longTitlesAreTruncated() {
        String huge = "A".repeat(1000);
        body = r -> """
                {"items":[{"id":"1","summary":"%s","location":"%s",
                  "start":{"dateTime":"2026-12-09T09:00:00Z"},"end":{"dateTime":"2026-12-09T10:00:00Z"}}]}"""
                .formatted(huge, huge);

        GoogleEvent event = api.listEvents("T", FROM, TO, SAO_PAULO).get(0);

        assertThat(event.title()).hasSize(200);
        assertThat(event.location()).hasSize(200);
    }

    @Test
    void stopsAfterTheMaximumNumberOfPages() {
        body = r -> "{\"items\":[],\"nextPageToken\":\"SEMPRE-MAIS\"}";

        api.listEvents("T", FROM, TO, SAO_PAULO);

        assertThat(received).hasSize(5);
    }

    @Test
    void anEmptyOrMissingBodyMeansNoEvents() {
        body = r -> "{}";
        assertThat(api.listEvents("T", FROM, TO, SAO_PAULO)).isEmpty();
    }

    @Test
    void googleRefusingTheReadIsAGoogleApiException() {
        status = 401;
        body = r -> "{\"error\":{\"code\":401}}";

        assertThatThrownBy(() -> api.listEvents("T", FROM, TO, SAO_PAULO))
                .isInstanceOf(GoogleApiException.class)
                .hasMessageContaining("401");
    }

    // ───────────────────────────── revogar ─────────────────────────────

    @Test
    void revokePostsTheToken() {
        api.revoke("o-token");

        assertThat(received.get(0).path()).isEqualTo("/revoke");
        assertThat(received.get(0).form()).containsEntry("token", "o-token");
    }

    @Test
    void revokeNeverThrowsEvenIfGoogleFails() {
        status = 500;
        assertThatCode(() -> api.revoke("t")).doesNotThrowAnyException();

        server.stop(0);
        assertThatCode(() -> api.revoke("t")).doesNotThrowAnyException();
    }

    @Test
    void theDefaultConstructorTargetsTheRealGoogleEndpoints() {
        GoogleHttpApi.Endpoints google = GoogleHttpApi.Endpoints.google();

        assertThat(google.token()).startsWith("https://oauth2.googleapis.com/");
        assertThat(google.revoke()).startsWith("https://oauth2.googleapis.com/");
        assertThat(google.events()).startsWith("https://www.googleapis.com/calendar/v3/");
        assertThat(new GoogleConfig()
                        .googleApi(GoogleTestSupport.configured(), new EncryptionProperties(GoogleTestSupport.KEY)))
                .isInstanceOf(GoogleHttpApi.class);
    }
}
