package br.com.pietroalves.dev.ritmo.finance.model;

/** Dinheiro é sempre um inteiro de centavos ({@code long}); nunca ponto flutuante. */
public final class Money {

    /**
     * Teto de um valor informado: um bilhão de reais. Com os limites de quantidade do módulo, nenhuma soma
     * passa do maior inteiro exato do JavaScript (2^53).
     */
    public static final long MAX_CENTS = 100_000_000_000L;

    private Money() {}
}
