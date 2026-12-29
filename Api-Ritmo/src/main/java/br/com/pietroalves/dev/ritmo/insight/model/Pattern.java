package br.com.pietroalves.dev.ritmo.insight.model;

import java.util.List;

/**
 * Uma coincidência observada nos registros da pessoa. Nunca afirma causa nem aconselha.
 *
 * @param statement a frase principal
 * @param details   frases complementares (pode ser vazia)
 * @param sample    de quantos dias ou registros o padrão saiu
 * @param chart     pontos do gráfico; vazia quando um gráfico não ajuda
 */
public record Pattern(
        InsightKind kind,
        String title,
        String statement,
        List<String> details,
        String sample,
        List<Point> chart,
        String link)
        implements Insight {

    /** Copia as listas, para o padrão não mudar depois de pronto. */
    public Pattern {
        details = List.copyOf(details);
        chart = List.copyOf(chart);
    }

    /**
     * Uma barra do gráfico.
     *
     * @param display o valor já escrito para leitura, por exemplo "2h30"
     */
    public record Point(String label, long value, String display) {}

    /** Monta o padrão com o título e o link do seu tipo. */
    static Pattern of(InsightKind kind, String statement, List<String> details, String sample, List<Point> chart) {
        return new Pattern(kind, kind.title(), statement, details, sample, chart, kind.link());
    }
}
