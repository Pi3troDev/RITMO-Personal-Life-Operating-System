package br.com.pietroalves.dev.ritmo.google;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import br.com.pietroalves.dev.ritmo.support.IntegrationTest;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;

/** Sem credenciais do Google (o padrão de quem acabou de clonar o projeto): tudo continua funcionando. */
class GoogleNotConfiguredIT extends IntegrationTest {

    @Test
    void reportsNotConfiguredAndRefusesToStartTheFlow() throws Exception {
        TestSession me = registerUser();

        mvc.perform(get("/api/v1/integrations/google").header(HttpHeaders.AUTHORIZATION, me.bearer()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.configured").value(false))
                .andExpect(jsonPath("$.connected").value(false));
        mvc.perform(post("/api/v1/integrations/google/authorize").header(HttpHeaders.AUTHORIZATION, me.bearer()))
                .andExpect(status().isConflict());
    }

    @Test
    void theCallbackStillAnswersWithAnErrorRedirect() throws Exception {
        mvc.perform(get("/api/v1/integrations/google/callback").param("code", "x").param("state", "y"))
                .andExpect(status().isFound())
                .andExpect(header().string(HttpHeaders.LOCATION, "http://localhost:3000/agenda?google=erro"));
    }

    @Test
    void theAgendaWorksNormally() throws Exception {
        TestSession me = registerUser();

        mvc.perform(get("/api/v1/agenda").param("from", "2030-03-05").param("to", "2030-03-05")
                        .header(HttpHeaders.AUTHORIZATION, me.bearer()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(0));
    }
}
