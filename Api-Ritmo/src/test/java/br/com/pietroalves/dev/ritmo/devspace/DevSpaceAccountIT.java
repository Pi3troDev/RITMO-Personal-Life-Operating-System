package br.com.pietroalves.dev.ritmo.devspace;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;

/** Excluir a conta não deixa nada do Dev Space para trás. */
class DevSpaceAccountIT extends DevSpaceApiTest {

    private static final List<String> TABLES =
            List.of("dev_skills", "dev_bugs", "dev_ideas", "dev_jobs", "dev_boards");

    @Autowired
    private JdbcTemplate jdbc;

    @Test
    void deletingTheAccountErasesEverything() throws Exception {
        TestSession me = registerUser();
        idOf(me, SKILLS, "{\"area\":\"aws\",\"name\":\"S3\",\"status\":\"known\"}");
        idOf(me, BUGS, "{\"title\":\"t\",\"problem\":\"p\",\"projectId\":\"" + project(me) + "\"}");
        idOf(me, IDEAS, "{\"title\":\"t\"}");
        idOf(me, JOBS, "{\"company\":\"c\",\"role\":\"r\",\"status\":\"offer\"}");
        idOf(me, BOARDS, "{\"name\":\"q\"}");
        TABLES.forEach(table -> assertThat(rows(table, me)).as(table).isEqualTo(1));

        mvc.perform(delete("/api/v1/users/me")
                        .header(HttpHeaders.AUTHORIZATION, me.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"password\":\"" + PASSWORD + "\"}"))
                .andExpect(status().isNoContent());

        TABLES.forEach(table -> assertThat(rows(table, me)).as(table).isZero());
    }

    private int rows(String table, TestSession user) {
        return jdbc.queryForObject(
                "SELECT count(*) FROM " + table + " WHERE user_id = ?", Integer.class, UUID.fromString(user.userId()));
    }
}
