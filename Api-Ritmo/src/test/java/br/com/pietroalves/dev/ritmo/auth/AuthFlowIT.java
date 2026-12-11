package br.com.pietroalves.dev.ritmo.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import br.com.pietroalves.dev.ritmo.support.IntegrationTest;
import jakarta.servlet.http.Cookie;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;

/** Fluxos completos de autenticação contra a aplicação inteira e um PostgreSQL real. */
class AuthFlowIT extends IntegrationTest {

    @Test
    void registerOpensASessionAndTheProfileIsReadable() throws Exception {
        TestSession session = registerUser();

        mvc.perform(get("/api/v1/users/me").header(HttpHeaders.AUTHORIZATION, session.bearer()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(session.email()))
                .andExpect(jsonPath("$.createdAt").exists())
                .andExpect(jsonPath("$.settings.timezone").value("America/Sao_Paulo"))
                .andExpect(jsonPath("$.settings.theme").value("dark"))
                .andExpect(jsonPath("$.passwordHash").doesNotExist());
    }

    @Test
    void registerSetsAHardenedRefreshCookieAndNeverReturnsTheRefreshTokenInTheBody() throws Exception {
        String email = "cookie-" + UUID.randomUUID() + "@example.com";

        MvcResult result = mvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(email, PASSWORD, "Ana")))
                .andExpect(status().isCreated())
                .andExpect(header().string(HttpHeaders.CACHE_CONTROL, containsString("no-store")))
                .andExpect(jsonPath("$.tokenType").value("Bearer"))
                .andExpect(jsonPath("$.refreshToken").doesNotExist())
                .andReturn();

        String setCookie = result.getResponse().getHeader(HttpHeaders.SET_COOKIE);
        assertThat(setCookie).contains("HttpOnly").contains("SameSite=Strict").contains("Path=/api/v1/auth");
    }

    @Test
    void registerCreatesTheDefaultWorkspace() throws Exception {
        TestSession session = registerUser();

        mvc.perform(get("/api/v1/areas").header(HttpHeaders.AUTHORIZATION, session.bearer()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(9))
                .andExpect(jsonPath("$[0].name").value("Trabalho"));
        mvc.perform(get("/api/v1/boards/default").header(HttpHeaders.AUTHORIZATION, session.bearer()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.columns.length()").value(5))
                .andExpect(jsonPath("$.columns[1].statusCategory").value("todo"));
    }

    @Test
    void duplicateEmailIsRejectedEvenWithDifferentCase() throws Exception {
        TestSession session = registerUser();

        mvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(session.email().toUpperCase(), PASSWORD, "Outra")))
                .andExpect(status().isConflict());
    }

    @Test
    void weakPasswordIsRejected() throws Exception {
        mvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json("weak-" + UUID.randomUUID() + "@example.com", "curta1", "Ana")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").exists());
    }

    @Test
    void invalidBodyReturnsFieldErrorsWithoutInternals() throws Exception {
        mvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"nao-e-email\",\"password\":\"\",\"name\":\"\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.email").exists())
                .andExpect(jsonPath("$.errors.name").exists())
                .andExpect(content().string(not(containsString("Exception"))))
                .andExpect(content().string(not(containsString("br.com.pietroalves"))));
    }

    @Test
    void unknownJsonFieldsAreRejected() throws Exception {
        mvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"a@b.com\",\"password\":\"x\",\"isAdmin\":true}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void loginWorksAndWrongCredentialsGiveTheSameGenericError() throws Exception {
        TestSession session = registerUser();

        mvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"%s\",\"password\":\"%s\"}".formatted(session.email(), PASSWORD)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accessToken").exists());

        String wrongPassword = mvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"%s\",\"password\":\"senha-errada-123\"}".formatted(session.email())))
                .andExpect(status().isUnauthorized())
                .andReturn()
                .getResponse()
                .getContentAsString();
        String unknownEmail = mvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"ninguem-%s@example.com\",\"password\":\"senha-errada-123\"}"
                                .formatted(UUID.randomUUID())))
                .andExpect(status().isUnauthorized())
                .andReturn()
                .getResponse()
                .getContentAsString();

        // Mesma resposta: quem ataca não descobre quais e-mails existem.
        assertThat(wrongPassword).isEqualTo(unknownEmail);
    }

    @Test
    void protectedRoutesRequireAValidToken() throws Exception {
        mvc.perform(get("/api/v1/users/me")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/v1/users/me").header(HttpHeaders.AUTHORIZATION, "Bearer lixo"))
                .andExpect(status().isUnauthorized())
                .andExpect(header().string(HttpHeaders.CONTENT_TYPE, containsString("problem+json")));
        mvc.perform(get("/api/v1/tasks")).andExpect(status().isUnauthorized());
    }

    @Test
    void refreshRotatesTheTokenAndTheOldOneStopsWorking() throws Exception {
        TestSession session = registerUser();

        MvcResult refreshed = mvc.perform(
                        post("/api/v1/auth/refresh").cookie(new Cookie(REFRESH_COOKIE, session.refreshToken())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accessToken").exists())
                .andReturn();
        String newToken = refreshed.getResponse().getCookie(REFRESH_COOKIE).getValue();
        assertThat(newToken).isNotEqualTo(session.refreshToken());

        // Reusar o token antigo é sinal de roubo: falha e derruba também o token novo.
        mvc.perform(post("/api/v1/auth/refresh").cookie(new Cookie(REFRESH_COOKIE, session.refreshToken())))
                .andExpect(status().isUnauthorized());
        mvc.perform(post("/api/v1/auth/refresh").cookie(new Cookie(REFRESH_COOKIE, newToken)))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void refreshWithoutOrWithABogusCookieIsRejected() throws Exception {
        mvc.perform(post("/api/v1/auth/refresh")).andExpect(status().isUnauthorized());
        mvc.perform(post("/api/v1/auth/refresh").cookie(new Cookie(REFRESH_COOKIE, "inventado")))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void logoutRevokesTheRefreshToken() throws Exception {
        TestSession session = registerUser();

        mvc.perform(post("/api/v1/auth/logout").cookie(new Cookie(REFRESH_COOKIE, session.refreshToken())))
                .andExpect(status().isNoContent())
                .andExpect(header().string(HttpHeaders.SET_COOKIE, containsString("Max-Age=0")));
        mvc.perform(post("/api/v1/auth/refresh").cookie(new Cookie(REFRESH_COOKIE, session.refreshToken())))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void logoutAllRevokesEverySession() throws Exception {
        TestSession first = registerUser();
        MvcResult secondLogin = mvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"%s\",\"password\":\"%s\"}".formatted(first.email(), PASSWORD)))
                .andReturn();
        TestSession second = sessionFrom(first.email(), secondLogin);

        mvc.perform(post("/api/v1/auth/logout-all").header(HttpHeaders.AUTHORIZATION, first.bearer()))
                .andExpect(status().isNoContent());

        mvc.perform(post("/api/v1/auth/refresh").cookie(new Cookie(REFRESH_COOKIE, first.refreshToken())))
                .andExpect(status().isUnauthorized());
        mvc.perform(post("/api/v1/auth/refresh").cookie(new Cookie(REFRESH_COOKIE, second.refreshToken())))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void changingThePasswordRevokesSessionsAndSwitchesTheCredential() throws Exception {
        TestSession session = registerUser();
        String newPassword = "outra-senha-forte-456";

        mvc.perform(post("/api/v1/auth/change-password")
                        .header(HttpHeaders.AUTHORIZATION, session.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"currentPassword\":\"%s\",\"newPassword\":\"%s\"}"
                                .formatted(PASSWORD, newPassword)))
                .andExpect(status().isNoContent());

        mvc.perform(post("/api/v1/auth/refresh").cookie(new Cookie(REFRESH_COOKIE, session.refreshToken())))
                .andExpect(status().isUnauthorized());
        mvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"%s\",\"password\":\"%s\"}".formatted(session.email(), PASSWORD)))
                .andExpect(status().isUnauthorized());
        mvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"%s\",\"password\":\"%s\"}".formatted(session.email(), newPassword)))
                .andExpect(status().isOk());
    }

    @Test
    void changePasswordRejectsAWrongCurrentPassword() throws Exception {
        TestSession session = registerUser();

        mvc.perform(post("/api/v1/auth/change-password")
                        .header(HttpHeaders.AUTHORIZATION, session.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"currentPassword\":\"errada-errada-1\",\"newPassword\":\"outra-senha-forte-456\"}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void profileCanBeUpdatedPartially() throws Exception {
        TestSession session = registerUser();

        mvc.perform(patch("/api/v1/users/me")
                        .header(HttpHeaders.AUTHORIZATION, session.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"theme\":\"light\",\"dailyCapacityMinutes\":480}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.settings.theme").value("light"))
                .andExpect(jsonPath("$.settings.dailyCapacityMinutes").value(480))
                .andExpect(jsonPath("$.settings.timezone").value("America/Sao_Paulo"));
    }

    @Test
    void invalidSettingsAreRejected() throws Exception {
        TestSession session = registerUser();

        mvc.perform(patch("/api/v1/users/me")
                        .header(HttpHeaders.AUTHORIZATION, session.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"timezone\":\"Marte/Olympus\"}"))
                .andExpect(status().isBadRequest());
        mvc.perform(patch("/api/v1/users/me")
                        .header(HttpHeaders.AUTHORIZATION, session.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"theme\":\"neon\"}"))
                .andExpect(status().isBadRequest());
        mvc.perform(patch("/api/v1/users/me")
                        .header(HttpHeaders.AUTHORIZATION, session.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"dailyCapacityMinutes\":99999}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void deletingTheAccountRequiresThePasswordAndRemovesEverything() throws Exception {
        TestSession session = registerUser();

        mvc.perform(delete("/api/v1/users/me")
                        .header(HttpHeaders.AUTHORIZATION, session.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"password\":\"senha-errada-123\"}"))
                .andExpect(status().isBadRequest());

        mvc.perform(delete("/api/v1/users/me")
                        .header(HttpHeaders.AUTHORIZATION, session.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"password\":\"%s\"}".formatted(PASSWORD)))
                .andExpect(status().isNoContent());

        mvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"%s\",\"password\":\"%s\"}".formatted(session.email(), PASSWORD)))
                .andExpect(status().isUnauthorized());
    }

}
