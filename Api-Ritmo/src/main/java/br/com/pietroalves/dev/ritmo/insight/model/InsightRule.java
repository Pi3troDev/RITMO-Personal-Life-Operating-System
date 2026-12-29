package br.com.pietroalves.dev.ritmo.insight.model;

/** Uma regra determinística: os mesmos registros sempre dão o mesmo resultado (padrão Strategy). */
@FunctionalInterface
public interface InsightRule {

    /** Calcula o padrão ou diz o que falta para calculá-lo. */
    Insight evaluate(InsightData data);
}
