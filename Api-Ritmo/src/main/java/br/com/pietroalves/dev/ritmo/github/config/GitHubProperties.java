package br.com.pietroalves.dev.ritmo.github.config;

import br.com.pietroalves.dev.ritmo.crypto.SafeUrls;
import jakarta.validation.constraints.NotBlank;
import java.util.stream.Stream;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;
import org.springframework.validation.annotation.Validated;

/**
 * Configuração da integração com o GitHub (prefixo {@code ritmo.github}), via um GitHub App.
 *
 * <p>Opcional: sem as três primeiras o app funciona normalmente. Preencher só parte delas é erro.
 *
 * @param clientId     "Client ID" do GitHub App
 * @param clientSecret "Client secret" do app (SEGREDO: só por variável de ambiente)
 * @param appSlug      final do endereço {@code github.com/apps/<slug>}, para o link de instalação
 * @param redirectUri  endereço da nossa API para onde o GitHub devolve o usuário (Callback URL)
 * @param frontendUrl  endereço do front, destino final depois da conexão
 */
@Validated
@ConfigurationProperties(prefix = "ritmo.github")
public record GitHubProperties(
        @DefaultValue("") String clientId,
        @DefaultValue("") String clientSecret,
        @DefaultValue("") String appSlug,
        @DefaultValue("http://localhost:3000/api/v1/integrations/github/callback") @NotBlank String redirectUri,
        @DefaultValue("http://localhost:3000") @NotBlank String frontendUrl) {

    public GitHubProperties {
        long filled = Stream.of(clientId, clientSecret, appSlug).filter(v -> !v.isBlank()).count();
        if (filled != 0 && filled != 3) {
            throw new IllegalArgumentException(
                    "Configuração do GitHub incompleta: defina RITMO_GITHUB_CLIENT_ID, "
                            + "RITMO_GITHUB_CLIENT_SECRET e RITMO_GITHUB_APP_SLUG, ou nenhuma das três.");
        }
        if (!appSlug.isBlank() && !appSlug.matches("[A-Za-z0-9][A-Za-z0-9-]*")) {
            throw new IllegalArgumentException("RITMO_GITHUB_APP_SLUG: use só o final de github.com/apps/<slug>.");
        }
        SafeUrls.require(redirectUri, "ritmo.github.redirect-uri");
        SafeUrls.require(frontendUrl, "ritmo.github.frontend-url");
    }

    public boolean configured() {
        return !clientId.isBlank() && !clientSecret.isBlank() && !appSlug.isBlank();
    }

    /** Onde o usuário escolhe quais repositórios o app pode ler. */
    public String installUrl() {
        return "https://github.com/apps/" + appSlug + "/installations/new";
    }

    @Override
    public String toString() {
        return "GitHubProperties[configured=" + configured() + ", redirectUri=" + redirectUri + "]";
    }
}
