package br.com.pietroalves.dev.ritmo.auth.controller;

import br.com.pietroalves.dev.ritmo.config.SecurityProperties;
import java.time.Duration;
import org.springframework.http.ResponseCookie;
import org.springframework.stereotype.Component;

/**
 * Fábrica do cookie do refresh token (padrão Factory): todas as flags de segurança ficam num só lugar.
 *
 * <ul>
 *   <li>{@code HttpOnly}: JavaScript não lê o cookie (defesa contra XSS).
 *   <li>{@code Secure}: só trafega por HTTPS (ligado em produção).
 *   <li>{@code SameSite=Strict}: o navegador não envia o cookie em requisições vindas de outro site
 *       (defesa contra CSRF).
 *   <li>{@code Path}: o cookie só acompanha as rotas de autenticação.
 * </ul>
 */
@Component
public class RefreshCookieFactory {

    private static final String PATH = "/api/v1/auth";

    private final SecurityProperties.Refresh config;

    public RefreshCookieFactory(SecurityProperties properties) {
        this.config = properties.refresh();
    }

    /** Nome do cookie (para ler da requisição). */
    public String name() {
        return config.cookieName();
    }

    /** Cookie que entrega o token ao navegador. */
    public ResponseCookie create(String token) {
        return base(token).maxAge(config.ttl()).build();
    }

    /** Cookie que manda o navegador apagar o token. */
    public ResponseCookie clear() {
        return base("").maxAge(Duration.ZERO).build();
    }

    private ResponseCookie.ResponseCookieBuilder base(String value) {
        return ResponseCookie.from(config.cookieName(), value)
                .httpOnly(true)
                .secure(config.cookieSecure())
                .sameSite("Strict")
                .path(PATH);
    }
}
