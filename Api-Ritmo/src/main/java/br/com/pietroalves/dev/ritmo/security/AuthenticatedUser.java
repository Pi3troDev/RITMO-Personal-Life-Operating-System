package br.com.pietroalves.dev.ritmo.security;

import java.util.UUID;

/**
 * Quem está logado nesta requisição. Chega nos controllers com {@code @AuthenticationPrincipal}.
 * Só carrega o id: é por ele que todo acesso a dados é filtrado.
 *
 * @param id id do usuário (claim {@code sub} do JWT)
 */
public record AuthenticatedUser(UUID id) {}
