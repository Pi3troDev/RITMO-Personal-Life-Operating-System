package br.com.pietroalves.dev.ritmo.security;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import br.com.pietroalves.dev.ritmo.support.IntegrationTest;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.context.TestPropertySource;

/** Contexto próprio com limite baixo (3 tentativas por minuto) para provar o bloqueio. */
@TestPropertySource(properties = "ritmo.security.rate-limit.auth-requests=3")
class RateLimitIT extends IntegrationTest {

    @Test
    void blocksBruteForceOnLoginWith429() throws Exception {
        String body = "{\"email\":\"alvo@example.com\",\"password\":\"tentativa-123\"}";

        for (int i = 0; i < 3; i++) {
            mvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON).content(body))
                    .andExpect(status().isUnauthorized());
        }
        mvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isTooManyRequests())
                .andExpect(header().exists(HttpHeaders.RETRY_AFTER));
    }
}
