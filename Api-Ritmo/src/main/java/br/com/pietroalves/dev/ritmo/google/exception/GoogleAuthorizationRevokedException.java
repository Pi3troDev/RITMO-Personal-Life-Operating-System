package br.com.pietroalves.dev.ritmo.google.exception;

/** O usuário revogou o acesso no Google (ou o refresh token venceu): é preciso conectar de novo. */
public class GoogleAuthorizationRevokedException extends GoogleApiException {

    private static final long serialVersionUID = 1L;

    public GoogleAuthorizationRevokedException() {
        super("O acesso ao Google foi revogado ou expirou.");
    }
}
