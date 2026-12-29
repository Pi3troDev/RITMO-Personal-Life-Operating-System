package br.com.pietroalves.dev.ritmo.insight.model;

import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/** Como as horas com horário marcado na agenda se dividiram entre as áreas, nos últimos 30 dias. */
public final class AreaTimeRule implements InsightRule {

    static final int MIN_EVENTS = 10;
    static final int BARS = 6;

    @Override
    public Insight evaluate(InsightData data) {
        int events = data.agenda().size();
        if (events < MIN_EVENTS) {
            return Pending.of(
                    InsightKind.AREA_TIME,
                    "São necessários " + MIN_EVENTS + " compromissos com horário nos últimos 30 dias.",
                    events,
                    MIN_EVENTS);
        }
        Map<String, Long> totals = data.agenda().stream()
                .collect(Collectors.groupingBy(
                        InsightData.AreaTime::area, Collectors.summingLong(InsightData.AreaTime::minutes)));
        long all = totals.values().stream().mapToLong(Long::longValue).sum();
        List<Map.Entry<String, Long>> ranked = totals.entrySet().stream()
                .sorted(Map.Entry.<String, Long>comparingByValue(Comparator.reverseOrder())
                        .thenComparing(Map.Entry.comparingByKey()))
                .toList();
        Map.Entry<String, Long> first = ranked.get(0);
        boolean tie = ranked.size() > 1 && ranked.get(1).getValue().equals(first.getValue());
        String statement = tie
                ? "Mais de uma área empatou com o maior tempo na agenda."
                : "“%s” teve o maior tempo na agenda: %s de %s (%d%%)."
                        .formatted(
                                first.getKey(),
                                Phrases.duration(first.getValue()),
                                Phrases.duration(all),
                                Phrases.percent(first.getValue(), all));
        List<Pattern.Point> chart = ranked.stream()
                .limit(BARS)
                .map(area -> new Pattern.Point(area.getKey(), area.getValue(), Phrases.duration(area.getValue())))
                .toList();
        String sample = "%d compromissos encerrados nos últimos 30 dias. Google Calendar e dia inteiro não entram."
                .formatted(events);
        return Pattern.of(InsightKind.AREA_TIME, statement, List.of(), sample, chart);
    }
}
