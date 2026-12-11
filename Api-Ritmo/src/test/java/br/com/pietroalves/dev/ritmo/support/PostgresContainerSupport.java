package br.com.pietroalves.dev.ritmo.support;

import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.postgresql.PostgreSQLContainer;

/**
 * Sobe UM PostgreSQL real e descartável (em Docker) para todos os testes de integração.
 * O container é iniciado uma vez e reaproveitado; o Testcontainers o remove no fim.
 * Assim os testes não dependem de um banco instalado na máquina nem sujam o banco de desenvolvimento.
 */
public abstract class PostgresContainerSupport {

    private static final PostgreSQLContainer POSTGRES = new PostgreSQLContainer("postgres:17");

    static {
        POSTGRES.start();
    }

    @DynamicPropertySource
    static void datasourceProperties(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", POSTGRES::getJdbcUrl);
        registry.add("spring.datasource.username", POSTGRES::getUsername);
        registry.add("spring.datasource.password", POSTGRES::getPassword);
    }
}
