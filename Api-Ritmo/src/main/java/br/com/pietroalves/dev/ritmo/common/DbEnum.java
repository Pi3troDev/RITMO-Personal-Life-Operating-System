package br.com.pietroalves.dev.ritmo.common;

/**
 * Enum cujo valor no banco (e no JSON) é um texto em minúsculas, como {@code in_progress}.
 * O nome Java continua em maiúsculas ({@code IN_PROGRESS}).
 */
public interface DbEnum {

    /** Texto gravado no banco e usado no JSON. */
    String value();
}
