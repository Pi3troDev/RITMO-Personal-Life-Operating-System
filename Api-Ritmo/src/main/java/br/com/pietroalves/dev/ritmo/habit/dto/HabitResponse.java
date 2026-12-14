package br.com.pietroalves.dev.ritmo.habit.dto;

import br.com.pietroalves.dev.ritmo.common.PaletteColor;
import br.com.pietroalves.dev.ritmo.habit.model.Habit;
import br.com.pietroalves.dev.ritmo.habit.model.HabitStats;
import br.com.pietroalves.dev.ritmo.habit.model.HabitStatus;
import br.com.pietroalves.dev.ritmo.habit.model.TargetType;
import br.com.pietroalves.dev.ritmo.habit.model.Weekdays;
import com.fasterxml.jackson.annotation.JsonFormat;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.NavigableMap;
import java.util.UUID;

/**
 * Um hábito com os números calculados.
 *
 * @param goalId   objetivo para o qual o hábito conta (pode ser nulo)
 * @param schedule os dias que valiam a partir de cada data, da mais antiga para a mais nova
 */
public record HabitResponse(
        UUID id,
        String name,
        String icon,
        PaletteColor color,
        UUID areaId,
        UUID goalId,
        List<Integer> weekdays,
        @JsonFormat(pattern = "HH:mm") LocalTime suggestedTime,
        TargetType targetType,
        Integer targetValue,
        String targetUnit,
        String notes,
        HabitStatus status,
        Instant createdAt,
        List<ScheduleRule> schedule,
        HabitStats stats) {

    /** Dias previstos (0 = domingo) a partir de uma data; lista vazia é um período de pausa. */
    public record ScheduleRule(LocalDate from, List<Integer> weekdays) {}

    public static HabitResponse from(Habit habit, NavigableMap<LocalDate, Integer> rules, HabitStats stats) {
        return new HabitResponse(
                habit.getId(),
                habit.getName(),
                habit.getIcon(),
                habit.getColor(),
                habit.getAreaId(),
                habit.getGoalId(),
                Weekdays.fromMask(habit.getWeekdays()),
                habit.getSuggestedTime(),
                habit.getTargetType(),
                habit.getTargetValue(),
                habit.getTargetUnit(),
                habit.getNotes(),
                habit.getStatus(),
                habit.getCreatedAt(),
                rules.entrySet().stream()
                        .map(rule -> new ScheduleRule(rule.getKey(), Weekdays.fromMask(rule.getValue())))
                        .toList(),
                stats);
    }
}
