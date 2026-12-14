package br.com.pietroalves.dev.ritmo.user.dto;

import br.com.pietroalves.dev.ritmo.user.model.Theme;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * Atualização parcial (PATCH): só os campos enviados mudam; os ausentes ficam como estão.
 *
 * @param name                 novo nome
 * @param timezone             novo fuso (nome IANA)
 * @param locale               novo idioma, ex.: pt-BR
 * @param weekStartsOn         0 a 6
 * @param theme                dark, light ou system
 * @param currency             código ISO de 3 letras maiúsculas
 * @param dailyCapacityMinutes 0 a 1440
 */
public record UpdateProfileRequest(
        @Size(min = 1, max = 120) String name,
        @Size(max = 64) String timezone,
        @Pattern(regexp = "^[a-z]{2}(-[A-Z]{2})?$", message = "use o formato pt-BR") String locale,
        @Min(0) @Max(6) Integer weekStartsOn,
        Theme theme,
        @Pattern(regexp = "^[A-Z]{3}$", message = "use 3 letras maiúsculas, ex.: BRL") String currency,
        @Min(0) @Max(1440) Integer dailyCapacityMinutes) {}
