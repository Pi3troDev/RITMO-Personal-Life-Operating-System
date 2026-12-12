package br.com.pietroalves.dev.ritmo.google;

import jakarta.validation.constraints.NotBlank;
import java.net.URI;
import java.util.Base64;
import java.util.Locale;
import java.util.Set;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;
import org.springframework.validation.annotation.Validated;

/**
 * Configuração da integração com o Google (prefixo {@code ritmo.google}).
 *
 * <p>A integração é <b>opcional</b>: sem {@code clientId}, {@code clientSecret} e {@code encryptionKey} o
 * app funciona normalmente e o botão "Conectar ao Google" aparece desativado. Configurar só parte dessas
 * três coisas é um erro e a aplicação não sobe (falha rápida, melhor que falhar no meio do login).
 *
 * @param clientId      "Client ID" criado no Google Cloud Console
 * @param clientSecret  "Client secret" do mesmo cliente (SEGREDO: só por variável de ambiente)
 * @param encryptionKey chave AES-256 em Base64 (32 bytes) que cifra os tokens no banco
 * @param redirectUri   endereço da NOSSA API para onde o Google devolve o usuário; precisa ser igual ao
 *                      cadastrado no Google Cloud
 * @param frontendUrl   endereço do front, para onde mandamos o usuário depois da conexão
 */
@Validated
@ConfigurationProperties(prefix = "ritmo.google")
public record GoogleProperties(
        @DefaultValue("") String clientId,
        @DefaultValue("") String clientSecret,
        @DefaultValue("") String encryptionKey,
        @DefaultValue("http://localhost:3000/api/v1/integrations/google/callback") @NotBlank String redirectUri,
        @DefaultValue("http://localhost:3000") @NotBlank String frontendUrl) {

    private static final int KEY_BYTES = 32;
    private static final Set<String> LOCAL_HOSTS = Set.of("localhost", "127.0.0.1", "[::1]");

    public GoogleProperties {
        boolean anySet = !clientId.isBlank() || !clientSecret.isBlank() || !encryptionKey.isBlank();
        boolean allSet = !clientId.isBlank() && !clientSecret.isBlank() && !encryptionKey.isBlank();
        if (anySet && !allSet) {
            throw new IllegalArgumentException(
                    "Configuração do Google incompleta: defina RITMO_GOOGLE_CLIENT_ID, "
                            + "RITMO_GOOGLE_CLIENT_SECRET e RITMO_ENCRYPTION_KEY, ou nenhuma das três.");
        }
        if (allSet) {
            requireKeyOf32Bytes(encryptionKey);
        }
        requireSafeUrl(redirectUri, "redirect-uri");
        requireSafeUrl(frontendUrl, "frontend-url");
    }

    /** A integração está pronta para uso? */
    public boolean configured() {
        return !clientId.isBlank() && !clientSecret.isBlank() && !encryptionKey.isBlank();
    }

    private static void requireKeyOf32Bytes(String base64Key) {
        try {
            if (Base64.getDecoder().decode(base64Key).length != KEY_BYTES) {
                throw new IllegalArgumentException(
                        "RITMO_ENCRYPTION_KEY precisa ter 32 bytes. Gere: openssl rand -base64 32");
            }
        } catch (IllegalArgumentException invalidBase64) {
            throw new IllegalArgumentException(
                    "RITMO_ENCRYPTION_KEY inválida (Base64 de 32 bytes). Gere: openssl rand -base64 32", invalidBase64);
        }
    }

    /** Só https, ou http em localhost (para desenvolvimento). Evita mandar código/token por http aberto. */
    private static void requireSafeUrl(String value, String name) {
        URI uri = URI.create(value);
        boolean https = "https".equalsIgnoreCase(uri.getScheme());
        boolean localHttp = "http".equalsIgnoreCase(uri.getScheme()) && uri.getHost() != null
                && LOCAL_HOSTS.contains(uri.getHost().toLowerCase(Locale.ROOT));
        if (!https && !localHttp) {
            throw new IllegalArgumentException("ritmo.google." + name + " deve ser https (ou http em localhost).");
        }
    }

    @Override
    public String toString() {
        return "GoogleProperties[configured=" + configured() + ", redirectUri=" + redirectUri
                + ", frontendUrl=" + frontendUrl + "]"; // nunca imprime segredo nem chave
    }
}
