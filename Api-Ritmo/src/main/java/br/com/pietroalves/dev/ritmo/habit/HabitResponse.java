package br.com.pietroalves.dev.ritmo.habit;

import br.com.pietroalves.dev.ritmo.common.PaletteColor;
import com.fasterxml.jackson.annotation.JsonFormat;
import java.time.Instant;
import java.time.LocalTime;
import java.util.List;
import java.util.UUID;

/**
 * Um hábito com os números calculados.
 *
 * @param goalId sempre nulo: objetivos ainda não existem na API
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
        HabitStats stats) {

    static HabitResponse from(Habit habit, HabitStats stats) {
        return new HabitResponse(
                habit.getId(),
                habit.getName(),
                habit.getIcon(),
                habit.getColor(),
                habit.getAreaId(),
                null,
                Weekdays.fromMask(habit.getWeekdays()),
                habit.getSuggestedTime(),
                habit.getTargetType(),
                habit.getTargetValue(),
                habit.getTargetUnit(),
                habit.getNotes(),
                habit.getStatus(),
                habit.getCreatedAt(),
                stats);
    }
}
