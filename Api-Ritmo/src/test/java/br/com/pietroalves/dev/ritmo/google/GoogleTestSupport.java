package br.com.pietroalves.dev.ritmo.google;

import br.com.pietroalves.dev.ritmo.crypto.EncryptionProperties;
import br.com.pietroalves.dev.ritmo.crypto.TokenCipher;
import br.com.pietroalves.dev.ritmo.google.config.GoogleProperties;

/** Valores de teste da integração com o Google. */
public final class GoogleTestSupport {

    /** Base64 de 32 bytes ("0123456789abcdef0123456789abcdef"). Só para testes. */
    public static final String KEY = "MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY=";

    private GoogleTestSupport() {}

    public static TokenCipher cipher() {
        return new TokenCipher(new EncryptionProperties(KEY));
    }

    public static GoogleProperties configured() {
        return new GoogleProperties(
                "test-client-id", "test-client-secret",
                "http://localhost:3000/api/v1/integrations/google/callback", "http://localhost:3000");
    }

    public static GoogleProperties notConfigured() {
        return new GoogleProperties("", "", "http://localhost:3000/cb", "http://localhost:3000");
    }
}
