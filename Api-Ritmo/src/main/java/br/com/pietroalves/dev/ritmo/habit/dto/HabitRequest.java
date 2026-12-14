package br.com.pietroalves.dev.ritmo.habit.dto;

import br.com.pietroalves.dev.ritmo.common.PaletteColor;
import br.com.pietroalves.dev.ritmo.habit.model.HabitStatus;
import br.com.pietroalves.dev.ritmo.habit.model.TargetType;
import com.fasterxml.jackson.annotation.JsonFormat;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.LocalTime;
import java.util.List;
import java.util.UUID;

/**
 * Criação e edição de um hábito.
 *
 * @param icon     nome do ícone desenhado pela tela
 * @param weekdays 0 = domingo ... 6 = sábado
 */
public record HabitRequest(
        @NotBlank @Size(max = 80) String name,
        @NotNull @Pattern(regexp = "^[a-z-]{1,24}$") String icon,
        PaletteColor color,
        UUID areaId,
        @NotEmpty @Size(max = 7) List<@NotNull @Min(0) @Max(6) Integer> weekdays,
        @JsonFormat(pattern = "HH:mm") LocalTime suggestedTime,
        TargetType targetType,
        @Min(1) @Max(100_000) Integer targetValue,
        @Size(max = 20) String targetUnit,
        @Size(max = 2000) String notes,
        HabitStatus status) {

    /** Duração e quantidade precisam dizer quanto. */
    @AssertTrue(message = "informe quanto por dia")
    public boolean isTargetComplete() {
        return targetType == null || targetType == TargetType.CHECK || targetValue != null;
    }
}
