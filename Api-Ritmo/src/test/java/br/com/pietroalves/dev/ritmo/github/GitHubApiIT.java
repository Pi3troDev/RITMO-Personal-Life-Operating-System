package br.com.pietroalves.dev.ritmo.github;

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

import br.com.pietroalves.dev.ritmo.github.client.GitHubApi;
import br.com.pietroalves.dev.ritmo.github.client.GitHubApi.Commit;
import br.com.pietroalves.dev.ritmo.github.client.GitHubApi.GitHubTokens;
import br.com.pietroalves.dev.ritmo.github.client.GitHubApi.RepoInfo;
import br.com.pietroalves.dev.ritmo.github.exception.GitHubApiException;
import br.com.pietroalves.dev.ritmo.github.exception.GitHubAuthorizationRevokedException;
import br.com.pietroalves.dev.ritmo.github.model.GitHubConnection;
import br.com.pietroalves.dev.ritmo.github.repository.GitHubConnectionRepository;
import br.com.pietroalves.dev.ritmo.support.IntegrationTest;
import com.jayway.jsonpath.JsonPath;
import jakarta.servlet.http.Cookie;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.web.util.UriComponentsBuilder;

/** Conexão e leitura do GitHub de ponta a ponta, com o GitHub substituído por um falso. */
@TestPropertySource(properties = {
    "ritmo.github.client-id=it-client-id",
    "ritmo.github.client-secret=it-client-secret",
    "ritmo.github.app-slug=ritmo-it",
    "ritmo.github.frontend-url=http://localhost:3000",
    "ritmo.encryption.key=" + GitHubTestSupport.KEY
})
class GitHubApiIT extends IntegrationTest {

    private static final String BASE = "/api/v1/integrations/github";
    private static final String COOKIE = "ritmo_oauth_github";

    @MockitoBean
    GitHubApi github;

    @Autowired
    GitHubConnectionRepository connections;

    private String authorize(TestSession user) throws Exception {
        String response = mvc.perform(post(BASE + "/authorize").header(HttpHeaders.AUTHORIZATION, user.bearer()))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.SET_COOKIE, org.hamcrest.Matchers.containsString("HttpOnly")))
                .andReturn().getResponse().getContentAsString();
        String url = JsonPath.read(response, "$.url");
        return UriComponentsBuilder.fromUriString(url).build().getQueryParams().getFirst("state");
    }

    private String callback(String state, String cookie) throws Exception {
        var request = get(BASE + "/callback?code=the-code&state=" + state);
        if (cookie != null) {
            request.cookie(new Cookie(COOKIE, cookie));
        }
        return mvc.perform(request)
                .andExpect(status().isFound())
                .andReturn().getResponse().getHeader(HttpHeaders.LOCATION);
    }

    private void connect(TestSession user) throws Exception {
        when(github.exchangeCode(eq("the-code"), anyString()))
                .thenReturn(new GitHubTokens("ghu_em_claro", 28800L, "ghr_em_claro"));
        when(github.login("ghu_em_claro")).thenReturn("ana");
        String state = authorize(user);
        assertThat(callback(state, state)).isEqualTo("http://localhost:3000/projetos?github=conectado");
    }

    private String project(TestSession user, String repositoryUrl) throws Exception {
        String body = repositoryUrl == null
                ? "{\"name\":\"P\"}"
                : "{\"name\":\"P\",\"repositoryUrl\":\"" + repositoryUrl + "\"}";
        String response = mvc.perform(post("/api/v1/projects")
                        .header(HttpHeaders.AUTHORIZATION, user.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(response, "$.id");
    }

    private ResultActions activity(TestSession user, String projectId) throws Exception {
        return mvc.perform(get("/api/v1/projects/" + projectId + "/github")
                .header(HttpHeaders.AUTHORIZATION, user.bearer()));
    }

    private void stubRepository() {
        when(github.repository("ghu_em_claro", "ana", "ritmo"))
                .thenReturn(new RepoInfo("ana/ritmo", "https://github.com/ana/ritmo", true, "main"));
    }

    @Test
    void connectsShowsTheActivityAndDisconnects() throws Exception {
        TestSession me = registerUser();
        connect(me);
        stubRepository();
        when(github.commits("ghu_em_claro", "ana", "ritmo"))
                .thenReturn(List.of(new Commit("abc1234", "feat: algo", "Ana", null, null)));
        when(github.openIssues("ghu_em_claro", "ana", "ritmo"))
                .thenThrow(new GitHubApiException("sem permissão", 403));

        GitHubConnection stored = connections.findById(UUID.fromString(me.userId())).orElseThrow();
        assertThat(stored.getAccessTokenEnc()).doesNotContain("ghu_em_claro");
        assertThat(stored.getRefreshTokenEnc()).doesNotContain("ghr_em_claro");

        mvc.perform(get(BASE).header(HttpHeaders.AUTHORIZATION, me.bearer()))
                .andExpect(jsonPath("$.connected").value(true))
                .andExpect(jsonPath("$.login").value("ana"))
                .andExpect(jsonPath("$.installUrl").value("https://github.com/apps/ritmo-it/installations/new"));

        activity(me, project(me, "https://github.com/ana/ritmo"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.state").value("ok"))
                .andExpect(jsonPath("$.repository.privateRepo").value(true))
                .andExpect(jsonPath("$.commits[0].message").value("feat: algo"))
                .andExpect(jsonPath("$.pullRequests").isEmpty())
                .andExpect(jsonPath("$.issues").value(org.hamcrest.Matchers.nullValue()));

        mvc.perform(delete(BASE).header(HttpHeaders.AUTHORIZATION, me.bearer())).andExpect(status().isNoContent());
        verify(github).revoke("ghu_em_claro");
        assertThat(connections.findById(UUID.fromString(me.userId()))).isEmpty();
    }

    @Test
    void aLinkSentToSomeoneElseConnectsNothing() throws Exception {
        TestSession attacker = registerUser();
        String state = authorize(attacker);

        assertThat(callback(state, null)).endsWith("github=erro");
        assertThat(callback(state, "outro")).endsWith("github=erro");
        verify(github, never()).exchangeCode(anyString(), anyString());
    }

    @Test
    void explainsWhyThereIsNoActivity() throws Exception {
        TestSession me = registerUser();
        activity(me, project(me, null)).andExpect(jsonPath("$.state").value("no_repository"));
        activity(me, project(me, "https://github.com/ana/ritmo"))
                .andExpect(jsonPath("$.state").value("not_connected"));

        connect(me);
        String projectId = project(me, "https://github.com/ana/ritmo");
        when(github.repository("ghu_em_claro", "ana", "ritmo"))
                .thenThrow(new GitHubApiException("404", 404));
        activity(me, projectId).andExpect(jsonPath("$.state").value("no_access"));

        org.mockito.Mockito.reset(github);
        when(github.repository("ghu_em_claro", "ana", "ritmo"))
                .thenThrow(new GitHubApiException("500", 500));
        activity(me, projectId).andExpect(jsonPath("$.state").value("unavailable"));

        org.mockito.Mockito.reset(github);
        when(github.repository("ghu_em_claro", "ana", "ritmo"))
                .thenThrow(new GitHubAuthorizationRevokedException());
        activity(me, projectId).andExpect(jsonPath("$.state").value("not_connected"));
        assertThat(connections.findById(UUID.fromString(me.userId()))).isEmpty();
    }

    @Test
    void oneUserNeverReachesAnothersProjectOrConnection() throws Exception {
        TestSession ana = registerUser();
        TestSession bruno = registerUser();
        connect(ana);
        String anasProject = project(ana, "https://github.com/ana/ritmo");

        activity(bruno, anasProject).andExpect(status().isNotFound());
        // Bruno usa o mesmo repositório num projeto dele: o token da Ana não é usado.
        activity(bruno, project(bruno, "https://github.com/ana/ritmo"))
                .andExpect(jsonPath("$.state").value("not_connected"));
        mvc.perform(get(BASE)).andExpect(status().isUnauthorized());
    }
}
