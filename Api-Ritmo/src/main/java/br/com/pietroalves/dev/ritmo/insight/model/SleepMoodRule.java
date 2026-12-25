package br.com.pietroalves.dev.ritmo.insight.model;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

/** O sono registrado nos dias de humor bom ou ótimo e nos demais, nos últimos 90 dias. */
public final class SleepMoodRule implements InsightRule {

    static final int WINDOW_DAYS = 90;
    static final int MIN_PAIRS = 14;
    static final int MIN_PER_GROUP = 5;
    static final int SIMILAR_MINUTES = 15;

    @Override
    public Insight evaluate(InsightData data) {
        LocalDate from = data.today().minusDays(WINDOW_DAYS - 1L);
        List<Integer> good = new ArrayList<>();
        List<Integer> other = new ArrayList<>();
        data.goodMood().forEach((day, isGood) -> {
            Integer minutes = data.sleep().get(day);
            if (minutes != null && !day.isBefore(from) && !day.isAfter(data.today())) {
                (isGood ? good : other).add(minutes);
            }
        });
        int pairs = good.size() + other.size();
        if (pairs < MIN_PAIRS) {
            return Pending.of(
                    InsightKind.SLEEP_MOOD,
                    "Registre o sono (Saúde) e o humor (Meu Dia) no mesmo dia.",
                    pairs,
                    MIN_PAIRS);
        }
        if (good.size() < MIN_PER_GROUP || other.size() < MIN_PER_GROUP) {
            return Pending.of(
                    InsightKind.SLEEP_MOOD,
                    "Para comparar, são necessários " + MIN_PER_GROUP
                            + " dias com humor bom ou ótimo e " + MIN_PER_GROUP + " com outro humor.",
                    Math.min(good.size(), MIN_PER_GROUP) + Math.min(other.size(), MIN_PER_GROUP),
                    2 * MIN_PER_GROUP);
        }
        long goodAverage = average(good);
        long otherAverage = average(other);
        String longer = goodAverage > otherAverage ? "mais longo" : "mais curto";
        String statement = Math.abs(goodAverage - otherAverage) < SIMILAR_MINUTES
                ? "O sono registrado foi parecido nos dias de humor bom ou ótimo e nos demais."
                : "Nos dias de humor bom ou ótimo, o sono registrado foi %s que nos demais.".formatted(longer);
        List<Pattern.Point> chart = List.of(
                new Pattern.Point("Humor bom ou ótimo", goodAverage, Phrases.duration(goodAverage)),
                new Pattern.Point("Outro humor", otherAverage, Phrases.duration(otherAverage)));
        String sample = "%d dias com sono e humor nos últimos 90 (%d e %d). É uma coincidência, não uma causa."
                .formatted(pairs, good.size(), other.size());
        return Pattern.of(InsightKind.SLEEP_MOOD, statement, List.of(), sample, chart);
    }

    private static long average(List<Integer> minutes) {
        return Math.round(minutes.stream().mapToInt(Integer::intValue).average().orElse(0));
    }
}
