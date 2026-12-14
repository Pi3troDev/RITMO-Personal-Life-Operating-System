package br.com.pietroalves.dev.ritmo.github.config;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import br.com.pietroalves.dev.ritmo.crypto.EncryptionProperties;
import br.com.pietroalves.dev.ritmo.github.GitHubTestSupport;
import br.com.pietroalves.dev.ritmo.github.client.GitHubApi;
import org.junit.jupiter.api.Test;

class GitHubPropertiesTest {

    private static final String LOCAL = "http://localhost:3000";

    @Test
    void emptyMeansTheIntegrationIsOff() {
        assertThat(GitHubTestSupport.notConfigured().configured()).isFalse();
        assertThat(GitHubTestSupport.configured().configured()).isTrue();
        assertThat(GitHubTestSupport.configured().installUrl())
                .isEqualTo("https://github.com/apps/ritmo-teste/installations/new");
    }

    @Test
    void aPartialOrMalformedConfigurationFailsAtStartup() {
        assertThatThrownBy(() -> new GitHubProperties("id", "secret", "", LOCAL, LOCAL))
                .hasMessageContaining("incompleta");
        assertThatThrownBy(() -> new GitHubProperties("id", "secret", "../outro", LOCAL, LOCAL))
                .hasMessageContaining("APP_SLUG");
        assertThatThrownBy(() -> new GitHubProperties("", "", "", "http://ritmo.example.com/cb", LOCAL))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void credentialsWithoutAnEncryptionKeyFailAtStartup() {
        assertThatThrownBy(() -> new GitHubConfig()
                        .gitHubApi(GitHubTestSupport.configured(), new EncryptionProperties("")))
                .hasMessageContaining("RITMO_ENCRYPTION_KEY");
        assertThat(new GitHubConfig()
                        .gitHubApi(GitHubTestSupport.notConfigured(), new EncryptionProperties("")))
                .isNotNull();
    }

    @Test
    void toStringNeverRevealsSecrets() {
        assertThat(GitHubTestSupport.configured().toString()).doesNotContain("test-client-secret");
        assertThat(new GitHubApi.GitHubTokens("ghu_abc", 1L, "ghr_def").toString())
                .doesNotContain("ghu_abc")
                .doesNotContain("ghr_def");
    }
}
