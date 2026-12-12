package br.com.pietroalves.dev.ritmo.security;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Duration;
import org.springframework.http.ResponseCookie;

/**
 * Amarra um fluxo OAuth ao navegador que o começou.
 *
 * <p>O retorno do provedor (Google, GitHub) é uma rota sem login: quem é o usuário vem do {@code state}.
 * Só isso não basta. Alguém poderia iniciar a conexão na própria conta e mandar o link para outra pessoa;
 * se ela autorizasse, os dados <b>dela</b> ficariam ligados à conta de quem mandou. Por isso o
 * {@code state} também vai num cookie, e o retorno só vale se o navegador o apresentar.
 */
public final class OAuthBinding {

    private static final Duration TTL = Duration.ofMinutes(10);

    private OAuthBinding() {}

    /**
     * @param name        nome do cookie
     * @param state       o mesmo {@code state} enviado ao provedor
     * @param redirectUri endereço de retorno; define o caminho do cookie e se ele exige https
     */
    public static ResponseCookie cookie(String name, String state, String redirectUri) {
        return base(name, state, redirectUri).maxAge(TTL).build();
    }

    /** Apaga o cookie depois do retorno. */
    public static ResponseCookie clear(String name, String redirectUri) {
        return base(name, "", redirectUri).maxAge(Duration.ZERO).build();
    }

    /** O navegador que voltou é o mesmo que começou? */
    public static boolean matches(String cookieValue, String state) {
        return cookieValue != null
                && state != null
                && MessageDigest.isEqual(
                        cookieValue.getBytes(StandardCharsets.UTF_8), state.getBytes(StandardCharsets.UTF_8));
    }

    private static ResponseCookie.ResponseCookieBuilder base(String name, String value, String redirectUri) {
        // Lax (e não Strict): o cookie precisa acompanhar a navegação que volta do provedor.
        return ResponseCookie.from(name, value)
                .httpOnly(true)
                .secure(redirectUri.startsWith("https://"))
                .sameSite("Lax")
                .path("/api/v1/integrations");
    }
}
