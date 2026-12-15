package br.com.pietroalves.dev.ritmo.english.dto;

import br.com.pietroalves.dev.ritmo.english.model.EnglishLevel;
import br.com.pietroalves.dev.ritmo.english.model.EnglishSettings;
import java.time.LocalDate;
import java.util.List;

/** As configurações do Centro de Inglês (o padrão, se o usuário nunca salvou). */
public record SettingsResponse(
        List<String> classKeywords,
        Integer weeklyGoalMinutes,
        EnglishLevel level,
        EnglishLevel targetLevel,
        LocalDate targetDate) {

    public static SettingsResponse from(EnglishSettings settings) {
        return new SettingsResponse(
                settings.getClassKeywords(),
                settings.getWeeklyGoalMinutes(),
                settings.getLevel(),
                settings.getTargetLevel(),
                settings.getTargetDate());
    }
}
