package br.com.pietroalves.dev.ritmo.user;

import java.util.UUID;

/**
 * Perfil devolvido pela API. Nunca inclui o hash da senha.
 *
 * @param id       id do usuário
 * @param email    e-mail
 * @param name     nome
 * @param settings preferências
 */
public record UserProfileResponse(UUID id, String email, String name, SettingsResponse settings) {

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

    static UserProfileResponse from(User user, UserSettings s) {
        return new UserProfileResponse(
                user.getId(),
                user.getEmail(),
                user.getName(),
                new SettingsResponse(
                        s.getTimezone(),
                        s.getLocale(),
                        s.getWeekStartsOn(),
                        s.getTheme(),
                        s.getCurrency(),
                        s.getDailyCapacityMinutes()));
    }
}
