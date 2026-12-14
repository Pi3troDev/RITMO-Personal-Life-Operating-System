package br.com.pietroalves.dev.ritmo.user.event;

import java.util.UUID;

/**
 * Evento publicado quando uma conta nova é criada (padrão Observer).
 *
 * <p>Quem cria a conta não precisa conhecer áreas, quadros ou preferências: cada módulo escuta o
 * evento e prepara o seu pedaço. Para adicionar um novo módulo basta criar um novo ouvinte, sem
 * mexer no cadastro (princípio Aberto/Fechado).
 *
 * @param userId id da conta recém-criada
 */
public record UserRegisteredEvent(UUID userId) {}
