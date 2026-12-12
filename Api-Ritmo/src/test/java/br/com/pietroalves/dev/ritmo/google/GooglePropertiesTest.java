package br.com.pietroalves.dev.ritmo.google;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;

class GooglePropertiesTest {

    private static final String LOCAL = "http://localhost:3000";

    @Test
    void emptyMeansTheIntegrationIsOff() {
        assertThat(GoogleTestSupport.notConfigured().configured()).isFalse();
        assertThat(GoogleTestSupport.configured().configured()).isTrue();
    }

    @Test
    void configuringOnlyPartOfItIsAnErrorSoItFailsAtStartup() {
        assertThatThrownBy(() -> new GoogleProperties("id", "", "", LOCAL, LOCAL))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("incompleta");
        assertThatThrownBy(() -> new GoogleProperties("id", "secret", "", LOCAL, LOCAL))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> new GoogleProperties("", "", GoogleTestSupport.KEY, LOCAL, LOCAL))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void theEncryptionKeyMustBe32BytesOfBase64() {
        assertThatThrownBy(() -> new GoogleProperties("id", "secret", "curta", LOCAL, LOCAL))
                .isInstanceOf(IllegalArgumentException.class);
        // 16 bytes em Base64 válido, mas pequeno demais para AES-256.
        assertThatThrownBy(() -> new GoogleProperties("id", "secret", "MDEyMzQ1Njc4OWFiY2RlZg==", LOCAL, LOCAL))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("32 bytes");
    }

    @Test
    void urlsMustBeHttpsExceptOnLocalhost() {
        assertThat(new GoogleProperties("", "", "", "https://ritmo.example.com/cb", "https://ritmo.example.com"))
                .isNotNull();
        assertThat(new GoogleProperties("", "", "", "http://127.0.0.1:8080/cb", LOCAL)).isNotNull();
        assertThatThrownBy(() -> new GoogleProperties("", "", "", "http://ritmo.example.com/cb", LOCAL))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> new GoogleProperties("", "", "", "http://localhost/cb", "ftp://x.com"))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void toStringNeverRevealsSecrets() {
        String text = GoogleTestSupport.configured().toString();

        assertThat(text).doesNotContain("test-client-secret").doesNotContain(GoogleTestSupport.KEY);
    }
}
