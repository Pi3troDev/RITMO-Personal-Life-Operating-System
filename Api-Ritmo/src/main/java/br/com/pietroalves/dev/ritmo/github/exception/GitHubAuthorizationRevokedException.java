package br.com.pietroalves.dev.ritmo.github.exception;

/** O acesso deixou de valer (revogado, expirado ou refresh token já usado): é preciso reconectar. */
public class GitHubAuthorizationRevokedException extends GitHubApiException {

    public GitHubAuthorizationRevokedException() {
        super("O acesso ao GitHub não vale mais.", 401);
    }
}
