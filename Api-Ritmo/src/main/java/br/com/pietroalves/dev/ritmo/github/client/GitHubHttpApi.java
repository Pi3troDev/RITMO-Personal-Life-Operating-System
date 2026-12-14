package br.com.pietroalves.dev.ritmo.github.client;

import br.com.pietroalves.dev.ritmo.github.config.GitHubProperties;
import br.com.pietroalves.dev.ritmo.github.exception.GitHubApiException;
import br.com.pietroalves.dev.ritmo.github.exception.GitHubAuthorizationRevokedException;
import br.com.pietroalves.dev.ritmo.github.model.RepositoryRef;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import java.net.http.HttpClient;
import java.time.Duration;
import java.time.Instant;
import java.time.format.DateTimeParseException;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Supplier;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;

/** Adaptador HTTP para o GitHub. Nunca registra tokens ou códigos em log. */
public class GitHubHttpApi implements GitHubApi {

    private static final Logger LOG = LoggerFactory.getLogger(GitHubHttpApi.class);
    private static final int MAX_TEXT = 200;
    private static final int LIST_SIZE = 10;
    /** Erros do GitHub que significam "reconecte". */
    private static final Set<String> REVOKED_REFRESH = Set.of("bad_refresh_token", "invalid_grant");

    /** Endereços do GitHub. O teste aponta para um servidor local de mentira. */
    public record Endpoints(String web, String api) {

        public static Endpoints github() {
            return new Endpoints("https://github.com", "https://api.github.com");
        }
    }

    private final GitHubProperties properties;
    private final Endpoints endpoints;
    private final RestClient http;

    public GitHubHttpApi(GitHubProperties properties, Endpoints endpoints) {
        this.properties = properties;
        this.endpoints = endpoints;
        JdkClientHttpRequestFactory factory =
                new JdkClientHttpRequestFactory(HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(3)).build());
        factory.setReadTimeout(Duration.ofSeconds(6));
        this.http = RestClient.builder()
                .requestFactory(factory)
                .defaultHeader(HttpHeaders.USER_AGENT, "ritmo-app")
                .build();
    }

    @Override
    public GitHubTokens exchangeCode(String code, String codeVerifier) {
        MultiValueMap<String, String> form = clientForm();
        form.add("code", code);
        form.add("code_verifier", codeVerifier);
        form.add("redirect_uri", properties.redirectUri());
        return requestTokens(form);
    }

    @Override
    public GitHubTokens refresh(String refreshToken) {
        MultiValueMap<String, String> form = clientForm();
        form.add("grant_type", "refresh_token");
        form.add("refresh_token", refreshToken);
        return requestTokens(form);
    }

    private MultiValueMap<String, String> clientForm() {
        MultiValueMap<String, String> form = new LinkedMultiValueMap<>();
        form.add("client_id", properties.clientId());
        form.add("client_secret", properties.clientSecret());
        return form;
    }

    /** O GitHub devolve erros com um campo {@code error}, muitas vezes com HTTP 200. */
    private GitHubTokens requestTokens(MultiValueMap<String, String> form) {
        TokenResponse response = call(() -> http.post()
                .uri(endpoints.web() + "/login/oauth/access_token")
                .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                .accept(MediaType.APPLICATION_JSON)
                .body(form)
                .retrieve()
                .body(TokenResponse.class));
        if (response != null && response.error() != null && REVOKED_REFRESH.contains(response.error())) {
            throw new GitHubAuthorizationRevokedException();
        }
        if (response == null || response.accessToken() == null) {
            throw new GitHubApiException("O GitHub recusou a troca de tokens.", 400);
        }
        return new GitHubTokens(response.accessToken(), response.expiresIn(), response.refreshToken());
    }

    @Override
    public String login(String accessToken) {
        UserDto user = get(accessToken, "/user", UserDto.class);
        if (user == null || user.login() == null) {
            throw new GitHubApiException("O GitHub não informou o usuário.", 502);
        }
        return user.login();
    }

    @Override
    public RepoInfo repository(String accessToken, String owner, String name) {
        RepoDto repo = get(accessToken, path(owner, name, ""), RepoDto.class);
        if (repo == null || repo.fullName() == null) {
            throw new GitHubApiException("Resposta inesperada do GitHub.", 502);
        }
        boolean isPrivate = Boolean.TRUE.equals(repo.isPrivate());
        return new RepoInfo(repo.fullName(), safeLink(repo.htmlUrl()), isPrivate, repo.defaultBranch());
    }

    @Override
    public List<Commit> commits(String accessToken, String owner, String name) {
        try {
            return list(accessToken, path(owner, name, "/commits?per_page=" + LIST_SIZE), CommitDto[].class).stream()
                    .map(GitHubHttpApi::toCommit)
                    .toList();
        } catch (GitHubApiException e) {
            if (e.status() == 409) {
                return List.of(); // repositório vazio
            }
            throw e;
        }
    }

    @Override
    public List<Item> openPullRequests(String accessToken, String owner, String name) {
        String path = path(owner, name, "/pulls?state=open&per_page=" + LIST_SIZE);
        return list(accessToken, path, IssueDto[].class).stream().map(GitHubHttpApi::toItem).toList();
    }

    @Override
    public List<Item> openIssues(String accessToken, String owner, String name) {
        // A rota de issues do GitHub também traz os pull requests: pedimos mais e filtramos.
        String path = path(owner, name, "/issues?state=open&per_page=50");
        return list(accessToken, path, IssueDto[].class).stream()
                .filter(issue -> issue.pullRequest() == null)
                .limit(LIST_SIZE)
                .map(GitHubHttpApi::toItem)
                .toList();
    }

    @Override
    public List<Run> latestRuns(String accessToken, String owner, String name) {
        RunsDto runs = get(accessToken, path(owner, name, "/actions/runs?per_page=1"), RunsDto.class);
        if (runs == null || runs.runs() == null) {
            return List.of();
        }
        return runs.runs().stream().limit(1).map(GitHubHttpApi::toRun).toList();
    }

    @Override
    public void revoke(String accessToken) {
        try {
            http.method(HttpMethod.DELETE)
                    .uri(endpoints.api() + "/applications/{clientId}/grant", properties.clientId())
                    .headers(h -> h.setBasicAuth(properties.clientId(), properties.clientSecret()))
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(Map.of("access_token", accessToken))
                    .retrieve()
                    .toBodilessEntity();
        } catch (RuntimeException e) {
            LOG.warn("Não foi possível revogar o acesso no GitHub: {}", e.getClass().getSimpleName());
        }
    }

    /** {@code owner} e {@code name} já vêm validados por {@link RepositoryRef}. */
    private static String path(String owner, String name, String suffix) {
        return "/repos/" + owner + "/" + name + suffix;
    }

    private <T> T get(String accessToken, String path, Class<T> type) {
        return call(() -> http.get()
                .uri(endpoints.api() + path)
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + accessToken)
                .header("X-GitHub-Api-Version", "2022-11-28")
                .accept(MediaType.parseMediaType("application/vnd.github+json"))
                .retrieve()
                .body(type));
    }

    private <T> List<T> list(String accessToken, String path, Class<T[]> type) {
        T[] items = get(accessToken, path, type);
        return items == null ? List.of() : Arrays.asList(items);
    }

    private static <T> T call(Supplier<T> request) {
        try {
            return request.get();
        } catch (RestClientResponseException e) {
            int status = e.getStatusCode().value();
            if (status == 401) {
                throw new GitHubAuthorizationRevokedException();
            }
            // 403 com cota zerada é limite de uso, não falta de permissão.
            HttpHeaders headers = e.getResponseHeaders();
            boolean rateLimited = headers != null && "0".equals(headers.getFirst("x-ratelimit-remaining"));
            int reported = rateLimited ? 429 : status;
            throw new GitHubApiException("O GitHub respondeu HTTP " + reported + ".", reported);
        } catch (GitHubApiException e) {
            throw e;
        } catch (RuntimeException e) {
            throw new GitHubApiException("Falha de comunicação com o GitHub.", e);
        }
    }

    private static Commit toCommit(CommitDto dto) {
        CommitDetails details = dto.commit();
        String message = details == null || details.message() == null ? "" : details.message();
        String firstLine = message.lines().findFirst().orElse("");
        CommitAuthor author = details == null ? null : details.author();
        return new Commit(
                dto.sha() == null ? "" : dto.sha().substring(0, Math.min(7, dto.sha().length())),
                limit(firstLine),
                author == null ? null : limit(author.name()),
                author == null ? null : instant(author.date()),
                safeLink(dto.htmlUrl()));
    }

    private static Run toRun(RunDto run) {
        return new Run(
                limit(run.name()),
                limit(run.headBranch()),
                run.status(),
                run.conclusion(),
                safeLink(run.htmlUrl()),
                instant(run.createdAt()));
    }

    private static Item toItem(IssueDto dto) {
        return new Item(
                dto.number(),
                limit(dto.title()),
                dto.user() == null ? null : limit(dto.user().login()),
                safeLink(dto.htmlUrl()),
                instant(dto.createdAt()),
                Boolean.TRUE.equals(dto.draft()));
    }

    /** Só devolvemos à tela links do próprio GitHub. */
    private static String safeLink(String url) {
        return url != null && url.startsWith("https://github.com/") ? url : null;
    }

    private static Instant instant(String value) {
        try {
            return value == null ? null : Instant.parse(value);
        } catch (DateTimeParseException e) {
            return null;
        }
    }

    private static String limit(String text) {
        return text == null || text.length() <= MAX_TEXT ? text : text.substring(0, MAX_TEXT);
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    record TokenResponse(
            @JsonProperty("access_token") String accessToken,
            @JsonProperty("expires_in") Long expiresIn,
            @JsonProperty("refresh_token") String refreshToken,
            String error) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    record UserDto(String login) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    record RepoDto(
            @JsonProperty("full_name") String fullName,
            @JsonProperty("html_url") String htmlUrl,
            @JsonProperty("private") Boolean isPrivate,
            @JsonProperty("default_branch") String defaultBranch) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    record CommitDto(String sha, CommitDetails commit, @JsonProperty("html_url") String htmlUrl) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    record CommitDetails(String message, CommitAuthor author) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    record CommitAuthor(String name, String date) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    record IssueDto(
            long number,
            String title,
            UserDto user,
            @JsonProperty("html_url") String htmlUrl,
            @JsonProperty("created_at") String createdAt,
            Boolean draft,
            @JsonProperty("pull_request") Object pullRequest) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    record RunsDto(@JsonProperty("workflow_runs") List<RunDto> runs) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    record RunDto(
            String name,
            @JsonProperty("head_branch") String headBranch,
            String status,
            String conclusion,
            @JsonProperty("html_url") String htmlUrl,
            @JsonProperty("created_at") String createdAt) {}
}
