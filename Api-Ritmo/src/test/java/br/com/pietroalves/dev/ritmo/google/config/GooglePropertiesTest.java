package br.com.pietroalves.dev.ritmo.google.config;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import br.com.pietroalves.dev.ritmo.crypto.EncryptionProperties;
import br.com.pietroalves.dev.ritmo.google.GoogleTestSupport;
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
        assertThatThrownBy(() -> new GoogleProperties("id", "", LOCAL, LOCAL))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("incompleta");
        assertThatThrownBy(() -> new GoogleProperties("", "secret", LOCAL, LOCAL))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void credentialsWithoutAnEncryptionKeyFailAtStartup() {
        assertThatThrownBy(() -> new GoogleConfig()
                        .googleApi(GoogleTestSupport.configured(), new EncryptionProperties("")))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("RITMO_ENCRYPTION_KEY");
    }

    @Test
    void urlsMustBeHttpsExceptOnLocalhost() {
        assertThat(new GoogleProperties("", "", "https://ritmo.example.com/cb", "https://ritmo.example.com"))
                .isNotNull();
        assertThat(new GoogleProperties("", "", "http://127.0.0.1:8080/cb", LOCAL)).isNotNull();
        assertThatThrownBy(() -> new GoogleProperties("", "", "http://ritmo.example.com/cb", LOCAL))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> new GoogleProperties("", "", "http://localhost/cb", "ftp://x.com"))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void toStringNeverRevealsSecrets() {
        assertThat(GoogleTestSupport.configured().toString()).doesNotContain("test-client-secret");
    }
}
