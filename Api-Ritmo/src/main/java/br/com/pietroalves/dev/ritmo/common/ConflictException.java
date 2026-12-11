package br.com.pietroalves.dev.ritmo.common;

/** A operação conflita com o estado atual (ex.: e-mail já cadastrado). Vira HTTP 409. */
public class ConflictException extends RuntimeException {

    private static final long serialVersionUID = 1L;

    public ConflictException(String message) {
        super(message);
    }
}
