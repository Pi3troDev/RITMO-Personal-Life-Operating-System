package br.com.pietroalves.dev.ritmo;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

/** Ponto de entrada da API do RITMO. */
@SpringBootApplication
@ConfigurationPropertiesScan
public class RitmoSystemApplication {

    public static void main(String[] args) {
        SpringApplication.run(RitmoSystemApplication.class, args);
    }
}
