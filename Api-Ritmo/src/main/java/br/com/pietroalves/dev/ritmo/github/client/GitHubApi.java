package br.com.pietroalves.dev.ritmo.github.client;

import br.com.pietroalves.dev.ritmo.github.exception.GitHubApiException;
import br.com.pietroalves.dev.ritmo.github.exception.GitHubAuthorizationRevokedException;
import java.time.Instant;
import java.util.List;

/**
 * O que o RITMO precisa do GitHub, e só isso (tudo leitura, fora a revogação). A regra de negócio depende
 * desta interface; nos testes ela é trocada por um GitHub falso.
 *
 * <p>Toda chamada de leitura lança {@link GitHubAuthorizationRevokedException} se o token não vale mais e
 * {@link GitHubApiException} (com o código HTTP) nas outras falhas.
 */
public interface GitHubApi {

    /** Troca o código devolvido pelo GitHub pelos tokens. */
    GitHubTokens exchangeCode(String code, String codeVerifier);

    /** Renova o acesso. O refresh token usado deixa de valer: guarde o novo. */
    GitHubTokens refresh(String refreshToken);

    /** Nome de usuário de quem autorizou. */
    String login(String accessToken);

    RepoInfo repository(String accessToken, String owner, String name);

    List<Commit> commits(String accessToken, String owner, String name);

    List<Item> openPullRequests(String accessToken, String owner, String name);

    List<Item> openIssues(String accessToken, String owner, String name);

    /** A execução mais recente do GitHub Actions (lista vazia se nunca houve). */
    List<Run> latestRuns(String accessToken, String owner, String name);

    /** Revoga o acesso do app para este usuário (melhor esforço: nunca lança exceção). */
    void revoke(String accessToken);

    /**
     * @param accessToken      token de acesso
     * @param expiresInSeconds validade; nulo se não expira
     * @param refreshToken     para renovar; nulo se não expira
     */
    record GitHubTokens(String accessToken, Long expiresInSeconds, String refreshToken) {
        @Override
        public String toString() {
            return "GitHubTokens[expiresInSeconds=" + expiresInSeconds + "]"; // nunca imprime tokens
        }
    }

    /** O repositório. */
    record RepoInfo(String fullName, String url, boolean privateRepo, String defaultBranch) {}

    /** Um commit: hash curto e primeira linha da mensagem. */
    record Commit(String sha, String message, String author, Instant date, String url) {}

    /** Um pull request ou uma issue. */
    record Item(long number, String title, String author, String url, Instant createdAt, boolean draft) {}

    /** A execução mais recente do GitHub Actions. */
    record Run(String name, String branch, String status, String conclusion, String url, Instant createdAt) {}
}
