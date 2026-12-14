package br.com.pietroalves.dev.ritmo.github;

import br.com.pietroalves.dev.ritmo.crypto.EncryptionProperties;
import br.com.pietroalves.dev.ritmo.crypto.TokenCipher;
import br.com.pietroalves.dev.ritmo.github.config.GitHubProperties;

/** Valores de teste. Nenhum é uma credencial de verdade. */
public final class GitHubTestSupport {

    /** Base64 de 32 bytes ("0123456789abcdef0123456789abcdef"). Só para testes. */
    static final String KEY = "MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY=";

    private GitHubTestSupport() {}

    public static TokenCipher cipher() {
        return new TokenCipher(new EncryptionProperties(KEY));
    }

    public static GitHubProperties configured() {
        return new GitHubProperties(
                "test-client-id", "test-client-secret", "ritmo-teste",
                "http://localhost:3000/api/v1/integrations/github/callback", "http://localhost:3000");
    }

    public static GitHubProperties notConfigured() {
        return new GitHubProperties("", "", "", "http://localhost:3000/cb", "http://localhost:3000");
    }
}
