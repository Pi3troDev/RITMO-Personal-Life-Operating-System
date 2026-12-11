package br.com.pietroalves.dev.ritmo.security;

/**
 * Contrato de um limitador de requisições. O filtro depende desta interface, não de uma
 * implementação: trocar a versão em memória por uma com Redis não exige mexer no filtro
 * (princípios da Inversão de Dependência e Aberto/Fechado).
 */
public interface RateLimiter {

    /**
     * Registra uma tentativa para a chave.
     *
     * @param key identifica quem está sendo limitado (ex.: IP + rota)
     * @return {@code true} se a tentativa é permitida; {@code false} se o limite estourou
     */
    boolean tryAcquire(String key);

    /** Segundos até a chave poder tentar de novo (usado no cabeçalho {@code Retry-After}). */
    long retryAfterSeconds();
}
