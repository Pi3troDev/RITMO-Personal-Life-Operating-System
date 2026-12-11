package br.com.pietroalves.dev.ritmo.area;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import br.com.pietroalves.dev.ritmo.support.IntegrationTest;
import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;

class AreaApiIT extends IntegrationTest {

    private static final String BODY = "{\"name\":\"%s\",\"color\":\"teal\",\"icon\":\"star\"}";

    @Test
    void createsReadsUpdatesAndDeletesAnArea() throws Exception {
        TestSession me = registerUser();

        String created = mvc.perform(post("/api/v1/areas")
                        .header(HttpHeaders.AUTHORIZATION, me.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(BODY.formatted("Hobbies")))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.position").value(9))
                .andReturn()
                .getResponse()
                .getContentAsString();
        String id = JsonPath.read(created, "$.id");

        mvc.perform(put("/api/v1/areas/" + id)
                        .header(HttpHeaders.AUTHORIZATION, me.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(BODY.formatted("Lazer")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Lazer"));

        mvc.perform(get("/api/v1/areas/" + id).header(HttpHeaders.AUTHORIZATION, me.bearer()))
                .andExpect(status().isOk());

        mvc.perform(delete("/api/v1/areas/" + id).header(HttpHeaders.AUTHORIZATION, me.bearer()))
                .andExpect(status().isNoContent());
        mvc.perform(get("/api/v1/areas/" + id).header(HttpHeaders.AUTHORIZATION, me.bearer()))
                .andExpect(status().isNotFound());
    }

    @Test
    void rejectsADuplicateName() throws Exception {
        TestSession me = registerUser();

        mvc.perform(post("/api/v1/areas")
                        .header(HttpHeaders.AUTHORIZATION, me.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(BODY.formatted("Trabalho"))) // já existe nas áreas padrão
                .andExpect(status().isConflict());
    }

    @Test
    void rejectsInvalidInput() throws Exception {
        TestSession me = registerUser();

        mvc.perform(post("/api/v1/areas")
                        .header(HttpHeaders.AUTHORIZATION, me.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"\",\"color\":\"Cor Inválida!\",\"icon\":\"x\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.name").exists())
                .andExpect(jsonPath("$.errors.color").exists());
    }

    @Test
    void otherUsersCannotSeeChangeOrDeleteMyArea() throws Exception {
        TestSession owner = registerUser();
        TestSession intruder = registerUser();
        String created = mvc.perform(post("/api/v1/areas")
                        .header(HttpHeaders.AUTHORIZATION, owner.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(BODY.formatted("Secreta")))
                .andReturn()
                .getResponse()
                .getContentAsString();
        String id = JsonPath.read(created, "$.id");

        mvc.perform(get("/api/v1/areas/" + id).header(HttpHeaders.AUTHORIZATION, intruder.bearer()))
                .andExpect(status().isNotFound());
        mvc.perform(put("/api/v1/areas/" + id)
                        .header(HttpHeaders.AUTHORIZATION, intruder.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(BODY.formatted("Hackeada")))
                .andExpect(status().isNotFound());
        mvc.perform(delete("/api/v1/areas/" + id).header(HttpHeaders.AUTHORIZATION, intruder.bearer()))
                .andExpect(status().isNotFound());

        // E a área continua intacta para o dono.
        mvc.perform(get("/api/v1/areas/" + id).header(HttpHeaders.AUTHORIZATION, owner.bearer()))
                .andExpect(jsonPath("$.name").value("Secreta"));
    }
}
