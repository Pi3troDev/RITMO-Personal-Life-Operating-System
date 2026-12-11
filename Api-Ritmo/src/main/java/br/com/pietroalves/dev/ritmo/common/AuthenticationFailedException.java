package br.com.pietroalves.dev.ritmo.common;

/**
 * Falha de autenticação (senha errada, token inválido ou expirado). Vira HTTP 401.
 * A mensagem é sempre genérica: nunca dizemos se foi o e-mail ou a senha que errou.
 */
public class AuthenticationFailedException extends RuntimeException {

    private static final long serialVersionUID = 1L;

    public AuthenticationFailedException(String message) {
        super(message);
    }
}
