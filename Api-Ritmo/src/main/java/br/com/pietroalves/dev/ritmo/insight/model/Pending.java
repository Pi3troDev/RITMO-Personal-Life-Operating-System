package br.com.pietroalves.dev.ritmo.insight.model;

/**
 * Um padrão que ainda não tem amostra suficiente.
 *
 * @param hint o que registrar para ele aparecer
 * @param have quanto da amostra mínima já existe
 * @param need a amostra mínima
 */
public record Pending(InsightKind kind, String title, String hint, int have, int need, String link)
        implements Insight {

    /** Monta a pendência com o título e o link do seu tipo. */
    static Pending of(InsightKind kind, String hint, int have, int need) {
        return new Pending(kind, kind.title(), hint, have, need, kind.link());
    }
}
