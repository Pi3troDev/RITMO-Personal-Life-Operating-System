package br.com.pietroalves.dev.ritmo.github.exception;

/** Falha ao falar com o GitHub. As mensagens nunca contêm tokens nem códigos. */
public class GitHubApiException extends RuntimeException {

    private final int status;

    public GitHubApiException(String message, int status) {
        super(message);
        this.status = status;
    }

    public GitHubApiException(String message, Throwable cause) {
        super(message, cause);
        this.status = 0;
    }

    /** Código HTTP devolvido pelo GitHub, ou 0 se nem houve resposta. */
    public int status() {
        return status;
    }
}
