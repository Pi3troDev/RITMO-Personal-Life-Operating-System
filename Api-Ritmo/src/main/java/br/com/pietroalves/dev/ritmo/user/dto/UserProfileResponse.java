package br.com.pietroalves.dev.ritmo.user.dto;

import br.com.pietroalves.dev.ritmo.user.model.Theme;
import br.com.pietroalves.dev.ritmo.user.model.User;
import br.com.pietroalves.dev.ritmo.user.model.UserSettings;
import java.time.Instant;
import java.util.UUID;

/**
 * Perfil devolvido pela API. Nunca inclui o hash da senha.
 *
 * @param id       id do usuário
 * @param email    e-mail
 * @param name     nome
 * @param createdAt data de criação da conta
 * @param settings  preferências
 */
public record UserProfileResponse(
        UUID id, String email, String name, Instant createdAt, SettingsResponse settings) {

    /**
     * Preferências do usuário.
     *
     * @param timezone             fuso horário (ex.: America/Sao_Paulo)
     * @param locale               idioma
     * @param weekStartsOn         0 = domingo ... 6 = sábado
     * @param theme                tema da interface
     * @param currency             moeda (código ISO)
     * @param dailyCapacityMinutes minutos que o usuário consegue dedicar por dia
     */
    public record SettingsResponse(
            String timezone,
            String locale,
            int weekStartsOn,
            Theme theme,
            String currency,
            int dailyCapacityMinutes) {}

    public static UserProfileResponse from(User user, UserSettings s) {
        return new UserProfileResponse(
                user.getId(),
                user.getEmail(),
                user.getName(),
                user.getCreatedAt(),
                new SettingsResponse(
                        s.getTimezone(),
                        s.getLocale(),
                        s.getWeekStartsOn(),
                        s.getTheme(),
                        s.getCurrency(),
                        s.getDailyCapacityMinutes()));
    }
}
