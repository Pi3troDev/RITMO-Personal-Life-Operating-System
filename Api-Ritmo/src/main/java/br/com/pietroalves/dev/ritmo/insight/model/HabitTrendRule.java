package br.com.pietroalves.dev.ritmo.insight.model;

import br.com.pietroalves.dev.ritmo.habit.model.HabitStats;
import java.time.LocalDate;
import java.util.List;

/**
 * Quanto do previsto foi feito nas últimas 4 semanas em comparação com as 4 anteriores. Hoje fica de fora,
 * porque o dia ainda não acabou.
 */
public final class HabitTrendRule implements InsightRule {

    static final int WINDOW_DAYS = 28;
    static final int MIN_EXPECTED = 14;
    static final int SIMILAR_POINTS = 5;

    private record Tally(int done, int expected) {}

    @Override
    public Insight evaluate(InsightData data) {
        LocalDate yesterday = data.today().minusDays(1);
        Tally recent = tally(data, yesterday.minusDays(WINDOW_DAYS - 1L), yesterday);
        Tally before = tally(data, yesterday.minusDays(2L * WINDOW_DAYS - 1), yesterday.minusDays(WINDOW_DAYS));
        if (recent.expected() < MIN_EXPECTED || before.expected() < MIN_EXPECTED) {
            return Pending.of(
                    InsightKind.HABIT_TREND,
                    "São necessários " + MIN_EXPECTED + " dias previstos de hábito em cada período de 4 semanas.",
                    Math.min(recent.expected(), MIN_EXPECTED) + Math.min(before.expected(), MIN_EXPECTED),
                    2 * MIN_EXPECTED);
        }
        long now = Phrases.percent(recent.done(), recent.expected());
        long then = Phrases.percent(before.done(), before.expected());
        String direction = now > then ? "subiu" : "caiu";
        String lead = Math.abs(now - then) < SIMILAR_POINTS ? "ficou parecida" : direction;
        String statement = "A marcação dos hábitos %s: %d%% do previsto nas últimas 4 semanas, %d%% nas 4 anteriores."
                .formatted(lead, now, then);
        String sample = "%d de %d dias previstos agora e %d de %d antes, somando todos os hábitos."
                .formatted(recent.done(), recent.expected(), before.done(), before.expected());
        List<Pattern.Point> chart = List.of(
                new Pattern.Point("4 semanas antes", then, then + "%"),
                new Pattern.Point("Últimas 4", now, now + "%"));
        return Pattern.of(InsightKind.HABIT_TREND, statement, List.of(), sample, chart);
    }

    private static Tally tally(InsightData data, LocalDate from, LocalDate to) {
        int done = 0;
        int expected = 0;
        for (InsightData.HabitLog habit : data.habits()) {
            // Antes de o hábito existir não há dia previsto.
            LocalDate start = habit.done().stream()
                    .reduce(habit.schedule().firstKey(), (first, day) -> day.isBefore(first) ? day : first);
            for (LocalDate day = from; !day.isAfter(to); day = day.plusDays(1)) {
                if (!day.isBefore(start)
                        && !habit.skipped().contains(day)
                        && HabitStats.scheduled(habit.schedule(), day)) {
                    expected++;
                    done += habit.done().contains(day) ? 1 : 0;
                }
            }
        }
        return new Tally(done, expected);
    }
}
