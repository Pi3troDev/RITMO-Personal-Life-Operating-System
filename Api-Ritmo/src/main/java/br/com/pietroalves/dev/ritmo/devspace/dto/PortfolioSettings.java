package br.com.pietroalves.dev.ritmo.devspace.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.List;
import java.util.UUID;

/** O que o dono configura (entrada e saída). */
public record PortfolioSettings(
        @NotNull @Pattern(regexp = "[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])") String slug,
        boolean enabled,
        @NotBlank @Size(max = 80) String displayName,
        @NotNull @Size(max = 120) String headline,
        @NotNull @Size(max = 1000) String bio,
        @NotNull @Size(max = 500) @Pattern(regexp = LINK) String githubUrl,
        @NotNull @Size(max = 500) @Pattern(regexp = LINK) String linkedinUrl,
        boolean showSkills,
        @NotNull @Size(max = 12) List<@NotNull UUID> projectIds) {

    /** Vazio, ou http/https sem usuário e senha. */
    public static final String LINK = "|https?://[^\\s@]+";
}
