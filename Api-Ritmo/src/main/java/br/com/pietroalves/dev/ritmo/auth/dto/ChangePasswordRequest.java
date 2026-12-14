package br.com.pietroalves.dev.ritmo.auth.dto;

import br.com.pietroalves.dev.ritmo.auth.service.PasswordPolicy;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * Troca de senha.
 *
 * @param currentPassword senha atual
 * @param newPassword     nova senha (segue a {@link PasswordPolicy})
 */
public record ChangePasswordRequest(
        @NotBlank @Size(max = 128) String currentPassword, @NotBlank @Size(max = 128) String newPassword) {

    @Override
    public String toString() {
        return "ChangePasswordRequest[***]";
    }
}
