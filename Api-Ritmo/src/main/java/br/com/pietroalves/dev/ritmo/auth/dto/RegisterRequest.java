package br.com.pietroalves.dev.ritmo.auth.dto;

import br.com.pietroalves.dev.ritmo.auth.service.PasswordPolicy;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * Dados de cadastro. A força da senha é verificada pela {@link PasswordPolicy}.
 *
 * @param name     nome de exibição
 * @param email    e-mail (vira o login)
 * @param password senha em texto puro, só no corpo da requisição; nunca é guardada nem logada
 */
public record RegisterRequest(
        @NotBlank @Size(max = 120) String name,
        @NotBlank @Email @Size(max = 254) String email,
        @NotBlank @Size(max = 128) String password) {

    /** Evita que a senha apareça por acidente em logs que imprimem o objeto. */
    @Override
    public String toString() {
        return "RegisterRequest[email=" + email + "]";
    }
}
