package br.com.pietroalves.dev.ritmo.github.config;

import br.com.pietroalves.dev.ritmo.crypto.EncryptionProperties;
import br.com.pietroalves.dev.ritmo.github.client.GitHubApi;
import br.com.pietroalves.dev.ritmo.github.client.GitHubHttpApi;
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
