package br.com.pietroalves.dev.ritmo.user.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * Apagar a conta exige a senha: um token roubado sozinho não basta para destruir os dados.
 *
 * @param password senha atual
 */
public record DeleteAccountRequest(@NotBlank @Size(max = 128) String password) {

    @Override
    public String toString() {
        return "DeleteAccountRequest[***]";
    }
}
