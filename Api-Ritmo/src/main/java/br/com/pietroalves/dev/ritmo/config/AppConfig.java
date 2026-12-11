package br.com.pietroalves.dev.ritmo.config;

import java.time.Clock;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

/** Beans de infraestrutura compartilhados. */
@Configuration
@EnableScheduling
public class AppConfig {

    /** Relógio injetável: nos testes trocamos por um relógio fixo em vez de depender da hora real. */
    @Bean
    Clock clock() {
        return Clock.systemUTC();
    }

    /** BCrypt com custo configurável. Nunca guardamos a senha, só este hash. */
    @Bean
    PasswordEncoder passwordEncoder(SecurityProperties properties) {
        return new BCryptPasswordEncoder(properties.bcryptStrength());
    }
}
