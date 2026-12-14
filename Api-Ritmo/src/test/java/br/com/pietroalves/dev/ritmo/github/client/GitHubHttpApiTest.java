package br.com.pietroalves.dev.ritmo.github.client;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import br.com.pietroalves.dev.ritmo.github.GitHubTestSupport;
import br.com.pietroalves.dev.ritmo.github.exception.GitHubApiException;
import br.com.pietroalves.dev.ritmo.github.exception.GitHubAuthorizationRevokedException;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import java.io.IOException;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.function.Function;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

/** Testa o adaptador HTTP contra um servidor local que imita o GitHub (sem internet, sem credenciais). */
class GitHubHttpApiTest {

    /** O que o "GitHub" recebeu. */
    private record Received(String method, String uri, String auth, String body) {}

    private HttpServer server;
    private final List<Received> received = new CopyOnWriteArrayList<>();
    private GitHubHttpApi api;

    private int status = 200;
    private String rateRemaining;
    private Function<Received, String> body = r -> "{}";

    @BeforeEach
    void startFakeGitHub() throws IOException {
        server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/", this::handle);
        server.start();
        String base = "http://127.0.0.1:" + server.getAddress().getPort();
        api = new GitHubHttpApi(GitHubTestSupport.configured(), new GitHubHttpApi.Endpoints(base, base));
    }

    @AfterEach
    void stopFakeGitHub() {
        server.stop(0);
    }

    private void handle(HttpExchange exchange) throws IOException {
        Received request = new Received(
                exchange.getRequestMethod(),
                exchange.getRequestURI().toString(),
                exchange.getRequestHeaders().getFirst("Authorization"),
                new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8));
        received.add(request);
        byte[] response = body.apply(request).getBytes(StandardCharsets.UTF_8);
        exchange.getResponseHeaders().add("Content-Type", "application/json");
        if (rateRemaining != null) {
            exchange.getResponseHeaders().add("x-ratelimit-remaining", rateRemaining);
        }
        exchange.sendResponseHeaders(status, response.length == 0 ? -1 : response.length);
        if (response.length > 0) {
            exchange.getResponseBody().write(response);
        }
        exchange.close();
    }

    @Test
    void exchangesTheCodeSendingTheSecretAndThePkceVerifier() {
        body = r -> "{\"access_token\":\"ghu_a\",\"expires_in\":28800,\"refresh_token\":\"ghr_r\","
                + "\"token_type\":\"bearer\",\"scope\":\"\"}";

        var tokens = api.exchangeCode("the-code", "the-verifier");

        assertThat(tokens.accessToken()).isEqualTo("ghu_a");
        assertThat(tokens.expiresInSeconds()).isEqualTo(28800);
        assertThat(tokens.refreshToken()).isEqualTo("ghr_r");
        assertThat(received.get(0).uri()).isEqualTo("/login/oauth/access_token");
        assertThat(received.get(0).body())
                .contains("client_id=test-client-id", "client_secret=test-client-secret")
                .contains("code=the-code", "code_verifier=the-verifier");
    }

    @Test
    void anErrorInsideASuccessfulResponseIsStillAnError() {
        body = r -> "{\"error\":\"bad_refresh_token\"}";
        assertThatThrownBy(() -> api.refresh("ghr_velho"))
                .isInstanceOf(GitHubAuthorizationRevokedException.class);
        assertThat(received.get(0).body()).contains("grant_type=refresh_token", "refresh_token=ghr_velho");

        body = r -> "{\"error\":\"incorrect_client_credentials\"}";
        assertThatThrownBy(() -> api.exchangeCode("c", "v"))
                .isExactlyInstanceOf(GitHubApiException.class)
                .hasMessageNotContaining("test-client-secret");
    }

    @Test
    void readsTheRepositoryAndTheUserWithTheBearerToken() {
        body = r -> r.uri().equals("/user")
                ? "{\"login\":\"ana\",\"id\":1}"
                : "{\"full_name\":\"ana/ritmo\",\"html_url\":\"https://github.com/ana/ritmo\","
                        + "\"private\":true,\"default_branch\":\"main\"}";

        assertThat(api.login("ghu_a")).isEqualTo("ana");
        var repository = api.repository("ghu_a", "ana", "ritmo");

        assertThat(repository.fullName()).isEqualTo("ana/ritmo");
        assertThat(repository.privateRepo()).isTrue();
        assertThat(received.get(1).uri()).isEqualTo("/repos/ana/ritmo");
        assertThat(received.get(1).auth()).isEqualTo("Bearer ghu_a");
    }

    @Test
    void keepsOnlyTheFirstLineOfACommitAndOnlyGitHubLinks() {
        body = r -> "[{\"sha\":\"abcdef1234567\",\"html_url\":\"javascript:alert(1)\",\"commit\":{"
                + "\"message\":\"feat: algo\\n\\ndetalhes longos\","
                + "\"author\":{\"name\":\"Ana\",\"date\":\"2026-12-01T10:00:00Z\"}}}]";

        var commit = api.commits("t", "ana", "ritmo").get(0);

        assertThat(commit.sha()).isEqualTo("abcdef1");
        assertThat(commit.message()).isEqualTo("feat: algo");
        assertThat(commit.date()).isEqualTo(Instant.parse("2026-12-01T10:00:00Z"));
        assertThat(commit.url()).isNull();
    }

    @Test
    void anEmptyRepositoryHasNoCommits() {
        status = 409;
        assertThat(api.commits("t", "ana", "ritmo")).isEmpty();
    }

    @Test
    void pullRequestsAreRemovedFromTheIssuesList() {
        body = r -> "[{\"number\":2,\"title\":\"um PR\",\"pull_request\":{\"url\":\"x\"}},"
                + "{\"number\":1,\"title\":\"um bug\",\"user\":{\"login\":\"bia\"},"
                + "\"html_url\":\"https://github.com/ana/ritmo/issues/1\",\"created_at\":\"ontem\"}]";

        var issues = api.openIssues("t", "ana", "ritmo");

        assertThat(issues).extracting(GitHubApi.Item::number).containsExactly(1L);
        assertThat(issues.get(0).author()).isEqualTo("bia");
        assertThat(issues.get(0).createdAt()).isNull(); // data inválida não derruba a lista
        assertThat(api.openPullRequests("t", "ana", "ritmo")).hasSize(2);
    }

    @Test
    void readsTheLatestRun() {
        body = r -> "{\"total_count\":9,\"workflow_runs\":[{\"name\":\"CI\",\"head_branch\":\"main\","
                + "\"status\":\"completed\",\"conclusion\":\"success\","
                + "\"html_url\":\"https://github.com/ana/ritmo/actions/runs/1\","
                + "\"created_at\":\"2026-12-01T10:00:00Z\"}]}";

        assertThat(api.latestRuns("t", "ana", "ritmo"))
                .singleElement()
                .satisfies(run -> assertThat(run.conclusion()).isEqualTo("success"));

        body = r -> "{}";
        assertThat(api.latestRuns("t", "ana", "ritmo")).isEmpty();
    }

    @Test
    void translatesHttpFailures() {
        status = 401;
        assertThatThrownBy(() -> api.login("t")).isInstanceOf(GitHubAuthorizationRevokedException.class);

        status = 404;
        assertThatThrownBy(() -> api.repository("t", "ana", "x"))
                .isInstanceOfSatisfying(GitHubApiException.class, e -> assertThat(e.status()).isEqualTo(404));

        status = 403;
        rateRemaining = "0"; // cota esgotada não é "sem permissão"
        assertThatThrownBy(() -> api.repository("t", "ana", "x"))
                .isInstanceOfSatisfying(GitHubApiException.class, e -> assertThat(e.status()).isEqualTo(429));
    }

    @Test
    void anUnreachableGitHubIsReportedWithoutDetails() {
        server.stop(0);

        assertThatThrownBy(() -> api.login("ghu_secreto"))
                .isInstanceOf(GitHubApiException.class)
                .hasMessageNotContaining("ghu_secreto");
    }

    @Test
    void revokingAsksGitHubAndNeverThrows() {
        status = 204;
        body = r -> "";
        api.revoke("ghu_a");

        assertThat(received.get(0).method()).isEqualTo("DELETE");
        assertThat(received.get(0).uri()).isEqualTo("/applications/test-client-id/grant");
        assertThat(received.get(0).auth()).startsWith("Basic ");
        assertThat(received.get(0).body()).contains("ghu_a");

        status = 500;
        assertThatCode(() -> api.revoke("ghu_a")).doesNotThrowAnyException();
    }
}
