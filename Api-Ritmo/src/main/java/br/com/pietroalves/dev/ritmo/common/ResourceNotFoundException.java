package br.com.pietroalves.dev.ritmo.common;

/**
 * O recurso não existe OU pertence a outro usuário. As duas situações viram o mesmo 404 de propósito:
 * assim ninguém descobre quais ids existem na conta de outras pessoas.
 */
public class ResourceNotFoundException extends RuntimeException {

    private static final long serialVersionUID = 1L;

    public ResourceNotFoundException(String message) {
        super(message);
    }
}
