package br.com.pietroalves.dev.ritmo.google.exception;

/** Falha ao falar com o Google (rede, resposta inesperada, erro do serviço). Nunca carrega tokens. */
public class GoogleApiException extends RuntimeException {

    private static final long serialVersionUID = 1L;

    public GoogleApiException(String message) {
        super(message);
    }

    public GoogleApiException(String message, Throwable cause) {
        super(message, cause);
    }
}
