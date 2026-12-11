package br.com.pietroalves.dev.ritmo.config;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Duration;
import java.util.List;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;
import org.springframework.validation.annotation.Validated;

/**
 * Configuração de segurança (prefixo {@code ritmo.security}). É validada na partida:
 * se faltar o segredo do JWT ou ele for curto, a aplicação nem sobe (falha rápida).
 *
 * @param jwt            assinatura do token de acesso
 * @param refresh        token de renovação e cookie
 * @param cors           origens do front liberadas
 * @param rateLimit      limite de tentativas nas rotas de autenticação
 * @param bcryptStrength custo do hash de senha (cada +1 dobra o tempo)
 */
@Validated
@ConfigurationProperties(prefix = "ritmo.security")
public record SecurityProperties(
        @Valid @NotNull Jwt jwt,
        @Valid @DefaultValue Refresh refresh,
        @Valid @NotNull Cors cors,
        @Valid @DefaultValue RateLimit rateLimit,
        @DefaultValue("12") @Min(4) @Max(16) int bcryptStrength) {

    /**
     * Token de acesso.
     *
     * @param secret    segredo HMAC; mínimo 32 caracteres (256 bits). Vem de variável de ambiente.
     * @param issuer    quem emitiu o token
     * @param accessTtl duração do token de acesso (curta de propósito)
     */
    public record Jwt(
            @NotBlank @Size(min = 32, message = "o segredo do JWT precisa de pelo menos 32 caracteres") String secret,
            @DefaultValue("ritmo-api") @NotBlank String issuer,
            @DefaultValue("15m") @NotNull Duration accessTtl) {

        @Override
        public String toString() {
            return "Jwt[secret=***, issuer=" + issuer + ", accessTtl=" + accessTtl + "]"; // nunca vaza o segredo
        }
    }

    /**
     * Token de renovação.
     *
     * @param ttl          validade
     * @param cookieSecure se {@code true}, o cookie só trafega em HTTPS (obrigatório em produção)
     * @param cookieName   nome do cookie
     */
    public record Refresh(
            @DefaultValue("14d") @NotNull Duration ttl,
            @DefaultValue("true") boolean cookieSecure,
            @DefaultValue("ritmo_refresh") @NotBlank String cookieName) {}

    /**
     * CORS.
     *
     * @param allowedOrigins origens exatas permitidas; {@code *} é proibido (usamos cookies)
     */
    public record Cors(@NotEmpty List<@NotBlank String> allowedOrigins) {

        /** Rejeita o curinga: com credenciais, liberar qualquer origem anularia a proteção. */
        public Cors {
            if (allowedOrigins != null && allowedOrigins.stream().anyMatch(o -> o.contains("*"))) {
                throw new IllegalArgumentException("ritmo.security.cors.allowed-origins não pode conter '*'");
            }
        }
    }

    /**
     * Limite de requisições.
     *
     * @param authRequests máximo de tentativas por IP e rota dentro da janela
     * @param window       tamanho da janela
     */
    public record RateLimit(
            @DefaultValue("10") @Min(1) int authRequests, @DefaultValue("1m") @NotNull Duration window) {}
}
