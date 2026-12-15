package br.com.pietroalves.dev.ritmo.english;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;

/** Excluir a conta não deixa nada do Centro de Inglês para trás, nem o contador diário de revisões. */
class EnglishAccountIT extends EnglishApiTest {

    private static final List<String> TABLES = List.of(
            "english_cards",
            "english_practice",
            "english_entries",
            "english_lessons",
            "english_settings",
            "english_review_days");

    @Test
    void deletingTheAccountErasesEverything() throws Exception {
        TestSession me = registerUser();
        TestSession bystander = registerUser();
        fill(me);
        fill(bystander);
        TABLES.forEach(table -> assertThat(rows(table, me)).as(table).isPositive());

        mvc.perform(delete("/api/v1/users/me")
                        .header(HttpHeaders.AUTHORIZATION, me.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"password\":\"" + PASSWORD + "\"}"))
                .andExpect(status().isNoContent());

        TABLES.forEach(table -> assertThat(rows(table, me)).as(table).isZero());
        // Quem não foi excluído continua com tudo.
        TABLES.forEach(table -> assertThat(rows(table, bystander)).as(table).isPositive());
    }

    private void fill(TestSession user) throws Exception {
        String id = card(user, "word");
        review(user, id, today, "good");
        practice(user, today, "reading", 10);
        idOf(user, ENTRIES, "{\"date\":\"" + today + "\",\"text\":\"hello world\"}");
        idOf(user, CLASSES, "{\"date\":\"" + today + "\",\"title\":\"Aula\",\"minutes\":30,\"eventRef\":\"e\"}");
        replace(user, SETTINGS, "{\"classKeywords\":[\"x\"],\"weeklyGoalMinutes\":10,\"level\":\"a1\","
                + "\"targetLevel\":\"a2\"}").andExpect(status().isOk());
    }
}
