package br.com.pietroalves.dev.ritmo.health.model;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.temporal.TemporalAdjusters;
import java.util.List;
import java.util.stream.IntStream;

/**
 * A atividade de uma semana (de segunda a domingo). É só uma soma: não dá nota nem julga.
 *
 * @param start          a segunda-feira
 * @param sessions       quantos treinos e caminhadas
 * @param minutes        a soma das durações
 * @param distanceMeters a soma das distâncias informadas
 */
public record WeeklyActivity(LocalDate start, int sessions, int minutes, int distanceMeters) {

    /** A segunda-feira da semana da data. */
    public static LocalDate startOf(LocalDate date) {
        return date.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
    }

    /**
     * As últimas semanas até a de hoje, da mais antiga para a atual, inclusive as sem treino.
     *
     * @param logs  treinos de qualquer data; os de fora do período são ignorados
     * @param weeks quantas semanas, no mínimo 1
     */
    public static List<WeeklyActivity> lastWeeks(List<WorkoutLog> logs, LocalDate today, int weeks) {
        LocalDate first = startOf(today).minusWeeks(weeks - 1L);
        return IntStream.range(0, weeks)
                .mapToObj(first::plusWeeks)
                .map(start -> of(logs, start))
                .toList();
    }

    private static WeeklyActivity of(List<WorkoutLog> logs, LocalDate start) {
        List<WorkoutLog> week = logs.stream()
                .filter(log -> startOf(log.getDoneOn()).equals(start))
                .toList();
        return new WeeklyActivity(
                start,
                week.size(),
                week.stream().mapToInt(WorkoutLog::getDurationMinutes).sum(),
                week.stream()
                        .mapToInt(log -> log.getDistanceMeters() == null ? 0 : log.getDistanceMeters())
                        .sum());
    }
}
