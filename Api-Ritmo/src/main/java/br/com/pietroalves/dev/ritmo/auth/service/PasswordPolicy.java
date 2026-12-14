package br.com.pietroalves.dev.ritmo.auth.service;

import br.com.pietroalves.dev.ritmo.common.InvalidRequestException;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import org.springframework.stereotype.Component;

/**
 * Regras de senha (responsabilidade única: só decide se uma senha é aceitável).
 *
 * <ul>
 *   <li>Mínimo de 10 caracteres: o tamanho pesa mais que símbolos obrigatórios.
 *   <li>Máximo de 72 bytes: limite do BCrypt, que ignoraria o resto em silêncio.
 *   <li>Precisa de letra e de número.
 *   <li>Não pode conter o e-mail inteiro.
 * </ul>
 */
@Component
public class PasswordPolicy {

    static final int MIN_LENGTH = 10;
    static final int MAX_BYTES = 72;

    /** Lança {@link InvalidRequestException} se a senha não for aceitável. */
    public void validate(String password, String email) {
        if (password.length() < MIN_LENGTH) {
            throw new InvalidRequestException("A senha precisa ter pelo menos " + MIN_LENGTH + " caracteres.");
        }
        if (password.getBytes(StandardCharsets.UTF_8).length > MAX_BYTES) {
            throw new InvalidRequestException("A senha é longa demais (máximo de " + MAX_BYTES + " bytes).");
        }
        boolean hasLetter = password.chars().anyMatch(Character::isLetter);
        boolean hasDigit = password.chars().anyMatch(Character::isDigit);
        if (!hasLetter || !hasDigit) {
            throw new InvalidRequestException("A senha precisa ter letras e números.");
        }
        if (email != null && !email.isBlank()
                && password.toLowerCase(Locale.ROOT).contains(email.toLowerCase(Locale.ROOT))) {
            throw new InvalidRequestException("A senha não pode conter o seu e-mail.");
        }
    }
}
