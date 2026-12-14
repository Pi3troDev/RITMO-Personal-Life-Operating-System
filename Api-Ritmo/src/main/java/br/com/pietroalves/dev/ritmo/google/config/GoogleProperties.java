package br.com.pietroalves.dev.ritmo.google.config;

import br.com.pietroalves.dev.ritmo.crypto.SafeUrls;
import jakarta.validation.constraints.NotBlank;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;
import org.springframework.validation.annotation.Validated;

/**
 * Configuração da integração com o Google (prefixo {@code ritmo.google}).
 *
 * <p>A integração é <b>opcional</b>: sem {@code clientId} e {@code clientSecret} o app funciona normalmente e
 * o botão aparece desativado. Configurar só um dos dois é erro e a aplicação não sobe (falha rápida).
 *
 * @param clientId      "Client ID" criado no Google Cloud Console
 * @param clientSecret  "Client secret" do mesmo cliente (SEGREDO: só por variável de ambiente)
 * @param redirectUri   endereço da NOSSA API para onde o Google devolve o usuário; precisa ser igual ao
 *                      cadastrado no Google Cloud
 * @param frontendUrl   endereço do front, para onde mandamos o usuário depois da conexão
 */
@Validated
@ConfigurationProperties(prefix = "ritmo.google")
public record GoogleProperties(
        @DefaultValue("") String clientId,
        @DefaultValue("") String clientSecret,
        @DefaultValue("http://localhost:3000/api/v1/integrations/google/callback") @NotBlank String redirectUri,
        @DefaultValue("http://localhost:3000") @NotBlank String frontendUrl) {

    public GoogleProperties {
        if (clientId.isBlank() != clientSecret.isBlank()) {
            throw new IllegalArgumentException(
                    "Configuração do Google incompleta: defina RITMO_GOOGLE_CLIENT_ID e "
                            + "RITMO_GOOGLE_CLIENT_SECRET, ou nenhum dos dois.");
        }
        SafeUrls.require(redirectUri, "ritmo.google.redirect-uri");
        SafeUrls.require(frontendUrl, "ritmo.google.frontend-url");
    }

    /** A integração está pronta para uso? (A chave de cifragem é conferida em {@link GoogleConfig}.) */
    public boolean configured() {
        return !clientId.isBlank() && !clientSecret.isBlank();
    }

    @Override
    public String toString() {
        return "GoogleProperties[configured=" + configured() + ", redirectUri=" + redirectUri
                + ", frontendUrl=" + frontendUrl + "]"; // nunca imprime segredo nem chave
    }
}
