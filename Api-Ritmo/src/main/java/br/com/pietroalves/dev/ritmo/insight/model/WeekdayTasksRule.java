package br.com.pietroalves.dev.ritmo.insight.model;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.format.TextStyle;
import java.util.Arrays;
import java.util.List;

/** Em que dia da semana há mais tarefas concluídas, nas últimas 12 semanas (cada dia aparece 12 vezes). */
public final class WeekdayTasksRule implements InsightRule {

    static final int WINDOW_DAYS = 84;
    static final int MIN_TASKS = 20;
    static final int MIN_DAYS = 10;

    @Override
    public Insight evaluate(InsightData data) {
        LocalDate from = data.today().minusDays(WINDOW_DAYS - 1L);
        List<LocalDate> done = data.completions().stream()
                .filter(day -> !day.isBefore(from) && !day.isAfter(data.today()))
                .toList();
        if (done.size() < MIN_TASKS) {
            return Pending.of(
                    InsightKind.WEEKDAY_TASKS,
                    "Conclua tarefas: são necessárias " + MIN_TASKS + " nas últimas 12 semanas.",
                    done.size(),
                    MIN_TASKS);
        }
        int days = (int) done.stream().distinct().count();
        if (days < MIN_DAYS) {
            return Pending.of(
                    InsightKind.WEEKDAY_TASKS,
                    "As conclusões precisam estar espalhadas em " + MIN_DAYS + " dias diferentes.",
                    days,
                    MIN_DAYS);
        }

        long[] totals = new long[7];
        done.forEach(day -> totals[day.getDayOfWeek().ordinal()]++);
        long best = Arrays.stream(totals).max().orElse(0);
        List<String> winners = Arrays.stream(DayOfWeek.values())
                .filter(day -> totals[day.ordinal()] == best)
                .map(day -> day.getDisplayName(TextStyle.FULL, Phrases.PT_BR))
                .toList();
        String statement = switch (winners.size()) {
            case 1 -> "O dia com mais tarefas concluídas foi %s: %d de %d."
                    .formatted(winners.get(0), best, done.size());
            case 2 -> "%s e %s empataram como os dias com mais conclusões: %d cada, de %d."
                    .formatted(capitalize(winners.get(0)), winners.get(1), best, done.size());
            default -> "Nenhum dia da semana se destacou nas tarefas concluídas.";
        };
        List<Pattern.Point> chart = Arrays.stream(DayOfWeek.values())
                .map(day -> new Pattern.Point(
                        capitalize(day.getDisplayName(TextStyle.SHORT, Phrases.PT_BR).replace(".", "")),
                        totals[day.ordinal()],
                        Long.toString(totals[day.ordinal()])))
                .toList();
        String sample = "%d tarefas concluídas em %d dias, nas últimas 12 semanas.".formatted(done.size(), days);
        return Pattern.of(InsightKind.WEEKDAY_TASKS, statement, List.of(), sample, chart);
    }

    private static String capitalize(String text) {
        return text.substring(0, 1).toUpperCase(Phrases.PT_BR) + text.substring(1);
    }
}
