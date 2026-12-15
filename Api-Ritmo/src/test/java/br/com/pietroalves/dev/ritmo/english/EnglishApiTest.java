package br.com.pietroalves.dev.ritmo.english;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import br.com.pietroalves.dev.ritmo.support.IntegrationTest;
import com.jayway.jsonpath.JsonPath;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

/** Atalhos comuns aos testes de ponta a ponta do Centro de Inglês. O fuso padrão do usuário é São Paulo. */
abstract class EnglishApiTest extends IntegrationTest {

    static final String CARDS = "/api/v1/english/cards";
    static final String PRACTICE = "/api/v1/english/practice";
    static final String ENTRIES = "/api/v1/english/entries";
    static final String CLASSES = "/api/v1/english/classes";
    static final String SETTINGS = "/api/v1/english/settings";
    static final String SUMMARY = "/api/v1/english/summary";

    final LocalDate today = LocalDate.now(ZoneId.of("America/Sao_Paulo"));

    @Autowired
    JdbcTemplate jdbc;

    private ResultActions send(TestSession user, MockHttpServletRequestBuilder request, String json) throws Exception {
        return mvc.perform(request
                .header(HttpHeaders.AUTHORIZATION, user.bearer())
                .contentType(MediaType.APPLICATION_JSON)
                .content(json));
    }

    ResultActions create(TestSession user, String path, String json) throws Exception {
        return send(user, post(path), json);
    }

    ResultActions replace(TestSession user, String path, String json) throws Exception {
        return send(user, put(path), json);
    }

    ResultActions remove(TestSession user, String path) throws Exception {
        return mvc.perform(delete(path).header(HttpHeaders.AUTHORIZATION, user.bearer()));
    }

    ResultActions read(TestSession user, String path) throws Exception {
        return mvc.perform(get(path).header(HttpHeaders.AUTHORIZATION, user.bearer()));
    }

    /** Cria e devolve o id, exigindo que tenha dado certo. */
    String idOf(TestSession user, String path, String json) throws Exception {
        String body = create(user, path, json)
                .andExpect(status().isCreated())
                .andReturn()
                .getResponse()
                .getContentAsString();
        return JsonPath.read(body, "$.id");
    }

    String card(TestSession user, String term) throws Exception {
        return idOf(user, CARDS, "{\"kind\":\"word\",\"term\":\"" + term + "\",\"meaning\":\"significado\"}");
    }

    String review(TestSession user, String cardId, LocalDate date, String grade) throws Exception {
        return create(user, CARDS + "/" + cardId + "/review", "{\"date\":\"" + date + "\",\"grade\":\"" + grade + "\"}")
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString();
    }

    String practice(TestSession user, LocalDate date, String skill, int minutes) throws Exception {
        return idOf(user, PRACTICE,
                "{\"date\":\"" + date + "\",\"skill\":\"" + skill + "\",\"minutes\":" + minutes + "}");
    }

    long rows(String table, TestSession user) {
        return jdbc.queryForObject(
                "select count(*) from " + table + " where user_id = ?", Long.class, UUID.fromString(user.userId()));
    }

    /** O JSON das configurações, sem palavras-chave. */
    static String settings(Integer goal, String level, String targetLevel) {
        return "{\"classKeywords\":[],\"weeklyGoalMinutes\":" + goal + ",\"level\":\"" + level
                + "\",\"targetLevel\":\"" + targetLevel + "\"}";
    }

    static String words(int count) {
        return "word ".repeat(count).strip();
    }
}
