package br.com.pietroalves.dev.ritmo.google;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import br.com.pietroalves.dev.ritmo.google.client.GoogleApi;
import br.com.pietroalves.dev.ritmo.google.client.GoogleApi.GoogleAccessToken;
import br.com.pietroalves.dev.ritmo.google.client.GoogleApi.GoogleTokens;
import br.com.pietroalves.dev.ritmo.google.dto.GoogleEvent;
import br.com.pietroalves.dev.ritmo.google.exception.GoogleApiException;
import br.com.pietroalves.dev.ritmo.google.exception.GoogleAuthorizationRevokedException;
import br.com.pietroalves.dev.ritmo.google.model.GoogleConnection;
import br.com.pietroalves.dev.ritmo.google.repository.GoogleConnectionRepository;
import br.com.pietroalves.dev.ritmo.support.IntegrationTest;
import com.jayway.jsonpath.JsonPath;
import jakarta.servlet.http.Cookie;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.web.util.UriComponentsBuilder;

/** O fluxo de conexão com o Google de ponta a ponta, com o Google substituído por um falso. */
@TestPropertySource(properties = {
    "ritmo.google.client-id=it-client-id",
    "ritmo.google.client-secret=it-client-secret",
    "ritmo.encryption.key=" + GoogleTestSupport.KEY,
    "ritmo.google.frontend-url=http://localhost:3000"
})
class GoogleApiIT extends IntegrationTest {

    private static final String BASE = "/api/v1/integrations/google";
    private static final String COOKIE = "ritmo_oauth_google";

    @MockitoBean
    GoogleApi google;

    @Autowired
    GoogleConnectionRepository connections;

    private String authorize(TestSession user) throws Exception {
        String response = mvc.perform(post(BASE + "/authorize").header(HttpHeaders.AUTHORIZATION, user.bearer()))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.SET_COOKIE, org.hamcrest.Matchers.allOf(
                        org.hamcrest.Matchers.startsWith(COOKIE + "="),
                        org.hamcrest.Matchers.containsString("HttpOnly"),
                        org.hamcrest.Matchers.containsString("SameSite=Lax"))))
                .andExpect(jsonPath("$.url").value(org.hamcrest.Matchers.startsWith("https://accounts.google.com/")))
                .andReturn().getResponse().getContentAsString();
        String url = JsonPath.read(response, "$.url");
        return UriComponentsBuilder.fromUriString(url).build().getQueryParams().getFirst("state");
    }

    /** O mesmo navegador que começou: volta com o cookie que casa com o state. */
    private String callbackRedirect(String query) throws Exception {
        String state = UriComponentsBuilder.fromUriString("/x?" + query).build().getQueryParams().getFirst("state");
        return callbackRedirect(query, state);
    }

    private String callbackRedirect(String query, String cookie) throws Exception {
        var request = get(BASE + "/callback?" + query); // sem Authorization: é o navegador voltando do Google
        if (cookie != null) {
            request.cookie(new Cookie(COOKIE, cookie));
        }
        return mvc.perform(request)
                .andExpect(status().isFound())
                .andExpect(header().string(HttpHeaders.CACHE_CONTROL, org.hamcrest.Matchers.containsString("no-store")))
                .andReturn().getResponse().getHeader(HttpHeaders.LOCATION);
    }

    private void assertConnected(TestSession user, boolean expected) throws Exception {
        mvc.perform(get(BASE).header(HttpHeaders.AUTHORIZATION, user.bearer()))
                .andExpect(jsonPath("$.connected").value(expected));
    }

    private static String eventJson(String title) {
        return "{\"title\":\"" + title + "\",\"start\":\"2030-03-05T12:00:00Z\",\"end\":\"2030-03-05T13:00:00Z\"}";
    }

    private void stubTokens() {
        when(google.exchangeCode(eq("the-code"), anyString()))
                .thenReturn(new GoogleTokens("access", "1//refresh-token-em-claro", 3600, "ana@gmail.com"));
        when(google.refreshAccessToken("1//refresh-token-em-claro"))
                .thenReturn(new GoogleAccessToken("access-1", 3600));
    }

    @Test
    void connectsShowsGoogleEventsInTheAgendaAndDisconnects() throws Exception {
        TestSession me = registerUser();
        stubTokens();
        when(google.listEvents(eq("access-1"), org.mockito.ArgumentMatchers.any(), org.mockito.ArgumentMatchers.any(),
                org.mockito.ArgumentMatchers.any()))
                .thenReturn(List.of(new GoogleEvent("g-1", "Dentista", Instant.parse("2030-03-05T12:30:00Z"),
                        Instant.parse("2030-03-05T13:30:00Z"), false, "Clínica")));

        mvc.perform(get(BASE).header(HttpHeaders.AUTHORIZATION, me.bearer()))
                .andExpect(jsonPath("$.configured").value(true))
                .andExpect(jsonPath("$.connected").value(false));

        String state = authorize(me);
        assertThat(callbackRedirect("code=the-code&state=" + state)).isEqualTo("http://localhost:3000/agenda?google=conectado");

        mvc.perform(get(BASE).header(HttpHeaders.AUTHORIZATION, me.bearer()))
                .andExpect(jsonPath("$.connected").value(true))
                .andExpect(jsonPath("$.email").value("ana@gmail.com"));

        // O token que está no banco é CIFRADO.
        GoogleConnection stored = connections.findById(UUID.fromString(me.userId())).orElseThrow();
        assertThat(stored.getRefreshTokenEnc()).doesNotContain("refresh-token-em-claro");

        // Um evento local no mesmo horário: os dois aparecem e são marcados como conflito.
        mvc.perform(post("/api/v1/events").header(HttpHeaders.AUTHORIZATION, me.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(eventJson("Aula")))
                .andExpect(status().isCreated());
        mvc.perform(get("/api/v1/agenda").param("from", "2030-03-05").param("to", "2030-03-05")
                        .header(HttpHeaders.AUTHORIZATION, me.bearer()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].kind").value("event"))
                .andExpect(jsonPath("$[1].kind").value("google"))
                .andExpect(jsonPath("$[1].title").value("Dentista"))
                .andExpect(jsonPath("$[1].refId").value("g-1"))
                .andExpect(jsonPath("$[1].location").value("Clínica"))
                .andExpect(jsonPath("$[0].conflict").value(true))
                .andExpect(jsonPath("$[1].conflict").value(true));

        mvc.perform(delete(BASE).header(HttpHeaders.AUTHORIZATION, me.bearer())).andExpect(status().isNoContent());
        verify(google).revoke("1//refresh-token-em-claro");
        assertConnected(me, false);
        mvc.perform(get("/api/v1/agenda").param("from", "2030-03-05").param("to", "2030-03-05")
                        .header(HttpHeaders.AUTHORIZATION, me.bearer()))
                .andExpect(jsonPath("$.length()").value(1));
    }

    @Test
    void aStateCannotBeReplayed() throws Exception {
        TestSession me = registerUser();
        stubTokens();
        String state = authorize(me);

        assertThat(callbackRedirect("code=the-code&state=" + state)).endsWith("google=conectado");
        // Quem interceptar a URL de volta e tentar de novo é recusado.
        assertThat(callbackRedirect("code=the-code&state=" + state)).endsWith("google=erro");
    }

    @Test
    void aLinkSentToSomeoneElseConnectsNothing() throws Exception {
        // Quem começa o fluxo manda o endereço a outra pessoa; o navegador dela não tem o cookie.
        TestSession attacker = registerUser();
        stubTokens();
        String state = authorize(attacker);

        assertThat(callbackRedirect("code=the-code&state=" + state, null)).endsWith("google=erro");
        assertThat(callbackRedirect("code=the-code&state=" + state, "outro-valor")).endsWith("google=erro");
        verify(google, never()).exchangeCode(anyString(), anyString());
        assertConnected(attacker, false);
    }

    @Test
    void forgedMissingOrDeniedCallbacksAreRefusedWithAGenericError() throws Exception {
        assertThat(callbackRedirect("code=the-code&state=inventado")).isEqualTo("http://localhost:3000/agenda?google=erro");
        assertThat(callbackRedirect("")).endsWith("google=erro");
        assertThat(callbackRedirect("code=x")).endsWith("google=erro");
        // O usuário clicou em "Cancelar" no Google.
        assertThat(callbackRedirect("error=access_denied&state=qualquer")).endsWith("google=erro");
        verify(google, never()).exchangeCode(anyString(), anyString());
    }

    @Test
    void theRedirectIsAlwaysTheConfiguredFrontendNeverSomethingFromTheUrl() throws Exception {
        String location = callbackRedirect("code=x&state=y&redirect=https://evil.example.com&next=//evil.example.com");

        assertThat(location).startsWith("http://localhost:3000/").doesNotContain("evil");
    }

    @Test
    void aFailureAtGoogleShowsAGenericErrorAndConnectsNothing() throws Exception {
        TestSession me = registerUser();
        when(google.exchangeCode(anyString(), anyString())).thenThrow(new GoogleApiException("falhou"));

        assertThat(callbackRedirect("code=the-code&state=" + authorize(me))).endsWith("google=erro");
        assertConnected(me, false);
    }

    @Test
    void connectingOneUserNeverConnectsAnother() throws Exception {
        TestSession ana = registerUser();
        TestSession bruno = registerUser();
        stubTokens();

        callbackRedirect("code=the-code&state=" + authorize(ana));

        assertConnected(ana, true);
        assertConnected(bruno, false);
        mvc.perform(get("/api/v1/agenda").param("from", "2030-03-05").param("to", "2030-03-05")
                        .header(HttpHeaders.AUTHORIZATION, bruno.bearer()))
                .andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    void ifTheUserRevokedAccessAtGoogleTheAgendaStillWorksAndTheConnectionIsRemoved() throws Exception {
        TestSession me = registerUser();
        stubTokens();
        callbackRedirect("code=the-code&state=" + authorize(me));
        when(google.refreshAccessToken(anyString())).thenThrow(new GoogleAuthorizationRevokedException());

        mvc.perform(get("/api/v1/agenda").param("from", "2030-03-05").param("to", "2030-03-05")
                        .header(HttpHeaders.AUTHORIZATION, me.bearer()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(0));
        assertConnected(me, false);
    }

    @Test
    void whenGoogleIsDownTheAgendaStillShowsLocalEvents() throws Exception {
        TestSession me = registerUser();
        stubTokens();
        callbackRedirect("code=the-code&state=" + authorize(me));
        when(google.listEvents(anyString(), org.mockito.ArgumentMatchers.any(), org.mockito.ArgumentMatchers.any(),
                org.mockito.ArgumentMatchers.any())).thenThrow(new GoogleApiException("fora do ar"));
        mvc.perform(post("/api/v1/events").header(HttpHeaders.AUTHORIZATION, me.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(eventJson("Local")))
                .andExpect(status().isCreated());

        mvc.perform(get("/api/v1/agenda").param("from", "2030-03-05").param("to", "2030-03-05")
                        .header(HttpHeaders.AUTHORIZATION, me.bearer()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].title").value("Local"));
    }

    @Test
    void everyRouteExceptTheCallbackRequiresAuthentication() throws Exception {
        mvc.perform(get(BASE)).andExpect(status().isUnauthorized());
        mvc.perform(post(BASE + "/authorize")).andExpect(status().isUnauthorized());
        mvc.perform(delete(BASE)).andExpect(status().isUnauthorized());
    }
}
