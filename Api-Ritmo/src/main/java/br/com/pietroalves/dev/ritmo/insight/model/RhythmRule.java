package br.com.pietroalves.dev.ritmo.insight.model;

import java.time.LocalDate;
import java.util.List;
import java.util.function.Function;
import java.util.function.LongFunction;
import java.util.stream.IntStream;

/**
 * Ritmo de estudo ou de leitura: as últimas 4 semanas (contando hoje) e as 4 anteriores, com o total de cada
 * uma das 8 semanas no gráfico.
 */
public final class RhythmRule implements InsightRule {

    static final int WINDOW_DAYS = 28;
    static final int WEEKS = 8;
    static final int MIN_DAYS = 3;

    private final InsightKind kind;
    private final Function<InsightData, List<InsightData.Amount>> source;
    private final LongFunction<String> format;
    private final String subject;
    private final String hint;

    private RhythmRule(
            InsightKind kind,
            Function<InsightData, List<InsightData.Amount>> source,
            LongFunction<String> format,
            String subject,
            String hint) {
        this.kind = kind;
        this.source = source;
        this.format = format;
        this.subject = subject;
        this.hint = hint;
    }

    static RhythmRule study() {
        return new RhythmRule(
                InsightKind.STUDY_RHYTHM,
                InsightData::studies,
                Phrases::duration,
                "de estudo",
                "Registre estudo em " + MIN_DAYS + " dias em cada período de 4 semanas.");
    }

    static RhythmRule reading() {
        return new RhythmRule(
                InsightKind.READING_RHYTHM,
                InsightData::reading,
                pages -> Phrases.count(pages, "página", "páginas"),
                "de leitura",
                "Registre leitura em " + MIN_DAYS + " dias em cada período de 4 semanas.");
    }

    @Override
    public Insight evaluate(InsightData data) {
        List<InsightData.Amount> all = source.apply(data);
        LocalDate today = data.today();
        List<InsightData.Amount> recent = between(all, today.minusDays(WINDOW_DAYS - 1L), today);
        List<InsightData.Amount> before =
                between(all, today.minusDays(2L * WINDOW_DAYS - 1), today.minusDays(WINDOW_DAYS));
        int recentDays = days(recent);
        int beforeDays = days(before);
        if (recentDays < MIN_DAYS || beforeDays < MIN_DAYS) {
            return Pending.of(
                    kind, hint, Math.min(recentDays, MIN_DAYS) + Math.min(beforeDays, MIN_DAYS), 2 * MIN_DAYS);
        }
        String statement = "Nas últimas 4 semanas: %s %s em %d dias. Nas 4 anteriores: %s em %d dias."
                .formatted(format.apply(sum(recent)), subject, recentDays, format.apply(sum(before)), beforeDays);
        List<Pattern.Point> chart = IntStream.range(0, WEEKS)
                .mapToObj(week -> {
                    LocalDate from = today.minusDays(7L * (WEEKS - week) - 1);
                    long total = sum(between(all, from, from.plusDays(6)));
                    return new Pattern.Point(Phrases.DAY_MONTH.format(from), total, format.apply(total));
                })
                .toList();
        String sample = "%d dias com registro nas últimas 8 semanas. No gráfico, o início de cada semana."
                .formatted(recentDays + beforeDays);
        return Pattern.of(kind, statement, List.of(), sample, chart);
    }

    private static List<InsightData.Amount> between(List<InsightData.Amount> all, LocalDate from, LocalDate to) {
        return all.stream()
                .filter(item -> !item.date().isBefore(from) && !item.date().isAfter(to))
                .toList();
    }

    private static int days(List<InsightData.Amount> items) {
        return (int) items.stream().map(InsightData.Amount::date).distinct().count();
    }

    private static long sum(List<InsightData.Amount> items) {
        return items.stream().mapToLong(InsightData.Amount::amount).sum();
    }
}
