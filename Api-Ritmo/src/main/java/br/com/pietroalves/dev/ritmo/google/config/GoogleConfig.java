package br.com.pietroalves.dev.ritmo.google.config;

import br.com.pietroalves.dev.ritmo.crypto.EncryptionProperties;
import br.com.pietroalves.dev.ritmo.google.client.GoogleApi;
import br.com.pietroalves.dev.ritmo.google.client.GoogleHttpApi;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/** Escolhe a implementação de {@link GoogleApi}: a que fala com o Google de verdade. Nos testes é trocada. */
@Configuration(proxyBeanMethods = false)
public class GoogleConfig {

    @Bean
    public GoogleApi googleApi(GoogleProperties properties, EncryptionProperties encryption) {
        if (properties.configured()) {
            encryption.requireFor("o Google");
        }
        return new GoogleHttpApi(properties, GoogleHttpApi.Endpoints.google());
    }
}
