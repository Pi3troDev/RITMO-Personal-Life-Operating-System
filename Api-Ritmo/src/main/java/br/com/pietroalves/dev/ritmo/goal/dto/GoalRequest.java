package br.com.pietroalves.dev.ritmo.goal.dto;

import br.com.pietroalves.dev.ritmo.common.PaletteColor;
import br.com.pietroalves.dev.ritmo.goal.model.GoalCategory;
import br.com.pietroalves.dev.ritmo.goal.model.GoalStatus;
import br.com.pietroalves.dev.ritmo.goal.model.MetricKind;
import br.com.pietroalves.dev.ritmo.goal.model.ProgressMode;
import jakarta.validation.Valid;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/**
 * Criação e edição de um objetivo.
 *
 * @param description por que isso importa
 * @param habitIds    os hábitos ligados; na edição, nulo mantém os que estão
 * @param milestones  marcos iniciais, considerados só na criação
 */
public record GoalRequest(
        @NotBlank @Size(max = 120) String name,
        @Size(max = 2000) String description,
        @NotNull GoalCategory category,
        PaletteColor color,
        @NotNull @Pattern(regexp = "^[a-z-]{1,24}$") String icon,
        UUID areaId,
        LocalDate targetDate,
        @NotNull ProgressMode progressMode,
        @Valid Metric metric,
        GoalStatus status,
        @Size(max = 50) List<@NotNull UUID> habitIds,
        @Size(max = 50) List<@Valid NewMilestone> milestones) {

    /** A meta numérica. */
    public record Metric(
            @NotNull MetricKind kind,
            @NotNull @DecimalMin("0.01") @DecimalMax("999999999999") BigDecimal target,
            @Size(max = 20) String unit) {}

    /** Um marco digitado no formulário. */
    public record NewMilestone(@NotBlank @Size(max = 200) String title) {}

    @AssertTrue(message = "informe a meta numérica")
    public boolean isMetricComplete() {
        return progressMode != ProgressMode.METRIC || metric != null;
    }
}
