package br.com.pietroalves.dev.ritmo.habit.model;

import java.time.LocalDate;
import java.util.Map;
import java.util.NavigableMap;

/**
 * Sequências e taxa de um hábito. São sempre calculadas, nunca gravadas.
 *
 * @param currentStreak dias previstos seguidos feitos até hoje
 * @param bestStreak    a maior sequência que já existiu
 * @param rate30d       feitos ÷ previstos nos últimos 30 dias, de 0 a 1; folga não conta
 */
public record HabitStats(int currentStreak, int bestStreak, double rate30d) {

    /**
     * @param schedule dias previstos (bits) a partir de cada data; antes da primeira vale a primeira
     * @param checkins o que foi registrado em cada dia
     * @param today    hoje no fuso do usuário; enquanto não acaba, não quebra a sequência
     */
    public static HabitStats of(
            NavigableMap<LocalDate, Integer> schedule, Map<LocalDate, CheckinStatus> checkins, LocalDate today) {
        LocalDate start = checkins.keySet().stream()
                .reduce(schedule.firstKey(), (first, day) -> day.isBefore(first) ? day : first);
        LocalDate window = today.minusDays(29);

        int run = 0;
        int best = 0;
        int done = 0;
        int expected = 0;
        for (LocalDate day = start; !day.isAfter(today); day = day.plusDays(1)) {
            CheckinStatus status = checkins.get(day);
            boolean made = status == CheckinStatus.DONE;
            boolean ignored = !scheduled(schedule, day)
                    || status == CheckinStatus.SKIPPED // folga: não soma e não quebra
                    || !made && day.equals(today);
            if (!ignored) {
                run = made ? run + 1 : 0;
                best = Math.max(best, run);
                if (!day.isBefore(window)) {
                    expected++;
                    done += made ? 1 : 0;
                }
            }
        }
        return new HabitStats(run, best, expected == 0 ? 0 : (double) done / expected);
    }

    public static boolean scheduled(NavigableMap<LocalDate, Integer> schedule, LocalDate day) {
        Map.Entry<LocalDate, Integer> rule = schedule.floorEntry(day);
        return Weekdays.contains(rule == null ? schedule.firstEntry().getValue() : rule.getValue(), day);
    }
}
