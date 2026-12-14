package br.com.pietroalves.dev.ritmo.auth.dto;

import java.util.UUID;

/**
 * Resposta de login/cadastro/refresh. O refresh token NÃO vem aqui: vai num cookie httpOnly,
 * inacessível ao JavaScript da página (protege contra roubo por XSS).
 *
 * @param accessToken JWT de curta duração, enviado em {@code Authorization: Bearer}
 * @param tokenType   sempre {@code Bearer}
 * @param expiresIn   segundos até o token de acesso expirar
 * @param user        resumo do usuário
 */
public record AuthResponse(String accessToken, String tokenType, long expiresIn, UserSummary user) {

    /**
     * Resumo do usuário.
     *
     * @param id    id
     * @param email e-mail
     * @param name  nome
     */
    public record UserSummary(UUID id, String email, String name) {}
}
