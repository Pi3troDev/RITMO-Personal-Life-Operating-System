package br.com.pietroalves.dev.ritmo.common;

/** Regra de negócio violada pelos dados enviados (ex.: senha fraca). Vira HTTP 400. */
public class InvalidRequestException extends RuntimeException {

    private static final long serialVersionUID = 1L;

    public InvalidRequestException(String message) {
        super(message);
    }
}
