package br.com.pietroalves.dev.ritmo.github;

import br.com.pietroalves.dev.ritmo.crypto.EncryptionProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/** Escolhe a implementação de {@link GitHubApi}: a que fala com o GitHub de verdade. Nos testes é trocada. */
@Configuration(proxyBeanMethods = false)
class GitHubConfig {

    @Bean
    GitHubApi gitHubApi(GitHubProperties properties, EncryptionProperties encryption) {
        if (properties.configured()) {
            encryption.requireFor("o GitHub");
        }
        return new GitHubHttpApi(properties, GitHubHttpApi.Endpoints.github());
    }
}
