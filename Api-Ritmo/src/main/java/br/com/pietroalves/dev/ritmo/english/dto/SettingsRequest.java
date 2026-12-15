package br.com.pietroalves.dev.ritmo.english.dto;

import br.com.pietroalves.dev.ritmo.devspace.dto.StorableText;
import br.com.pietroalves.dev.ritmo.english.model.EnglishLevel;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.util.List;

/**
 * As configurações do Centro de Inglês (o PUT troca todas).
 *
 * @param classKeywords      até 10 palavras para achar as aulas na agenda; repetidas ficam uma só vez
 * @param weeklyGoalMinutes  meta da semana; nulo = sem meta
 * @param targetDate         quando o usuário quer chegar ao nível desejado; opcional
 */
public record SettingsRequest(
        @NotNull @Size(max = 10) List<@NotBlank @Size(max = 40) @StorableText String> classKeywords,
        @Min(0) @Max(3000) Integer weeklyGoalMinutes,
        @NotNull EnglishLevel level,
        @NotNull EnglishLevel targetLevel,
        LocalDate targetDate) {}
