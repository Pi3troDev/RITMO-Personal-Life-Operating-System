package br.com.pietroalves.dev.ritmo.notification;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import br.com.pietroalves.dev.ritmo.support.IntegrationTest;
import com.jayway.jsonpath.JsonPath;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

/** A central de avisos de ponta a ponta: fontes reais, marcações, preferências e isolamento. */
class NotificationApiIT extends IntegrationTest {

    private static final String BASE = "/api/v1/notifications";
    private static final LocalDate TODAY = LocalDate.now(ZoneId.of("America/Sao_Paulo"));

    @Autowired
    private JdbcTemplate jdbc;

    private ResultActions send(TestSession user, MockHttpServletRequestBuilder request, String json) throws Exception {
        return mvc.perform(request
                .header(HttpHeaders.AUTHORIZATION, user.bearer())
                .contentType(MediaType.APPLICATION_JSON)
                .content(json));
    }

    private String list(TestSession user) throws Exception {
        return mvc.perform(get(BASE).header(HttpHeaders.AUTHORIZATION, user.bearer()))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString();
    }

    private String created(TestSession user, String url, String json) throws Exception {
        String body = send(user, post(url), json)
                .andExpect(status().isCreated())
                .andReturn()
                .getResponse()
                .getContentAsString();
        return JsonPath.read(body, "$.id");
    }

    private static String keyOf(String body, String title) {
        List<String> keys = JsonPath.read(body, "$.items[?(@.title=='" + title + "')].key");
        return keys.getFirst();
    }

    private static List<String> titles(String body) {
        return JsonPath.read(body, "$.items[*].title");
    }

    private static String mark(String key, String state) {
        return "{\"key\":\"" + key + "\",\"state\":\"" + state + "\"}";
    }

    private static String preferences(boolean tasks, String dayStart) {
        return ("{\"tasks\":%s,\"events\":true,\"english\":true,\"habits\":true,\"bills\":true,"
                        + "\"goals\":true,\"financeGoals\":true,\"dayStart\":\"%s\"}")
                .formatted(tasks, dayStart);
    }

    private void task(TestSession user, String title, LocalDate due) throws Exception {
        created(user, "/api/v1/tasks", "{\"title\":\"%s\",\"dueDate\":\"%s\"}".formatted(title, due));
    }

    private void event(TestSession user, String title) throws Exception {
        Instant start = Instant.now().plus(1, ChronoUnit.HOURS).truncatedTo(ChronoUnit.MINUTES);
        created(user, "/api/v1/events", "{\"title\":\"%s\",\"start\":\"%s\",\"end\":\"%s\"}"
                .formatted(title, start, start.plus(1, ChronoUnit.HOURS)));
    }

    @Test
    void everyRouteRequiresLogin() throws Exception {
        mvc.perform(get(BASE)).andExpect(status().isUnauthorized());
        mvc.perform(put(BASE + "/state").contentType(MediaType.APPLICATION_JSON).content(mark("a", "read")))
                .andExpect(status().isUnauthorized());
        mvc.perform(post(BASE + "/read-all")).andExpect(status().isUnauthorized());
        mvc.perform(get(BASE + "/preferences")).andExpect(status().isUnauthorized());
        mvc.perform(put(BASE + "/preferences").contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void gathersNoticesFromEveryModule() throws Exception {
        TestSession me = registerUser();
        task(me, "Entregar relatório", TODAY.minusDays(2));
        task(me, "Ligar hoje", TODAY);
        task(me, "Só semana que vem", TODAY.plusDays(7));
        event(me, "Dentista");
        event(me, "Aula de inglês");
        created(me, "/api/v1/habits", "{\"name\":\"Ler\",\"icon\":\"book\",\"weekdays\":[0,1,2,3,4,5,6]}");
        String account = created(me, "/api/v1/finance/accounts",
                "{\"name\":\"Conta\",\"kind\":\"checking\",\"initialBalanceCents\":0}");
        created(me, "/api/v1/finance/recurrences", ("{\"type\":\"expense\",\"description\":\"Aluguel\","
                        + "\"amountCents\":100000,\"accountId\":\"%s\",\"dayOfMonth\":5}")
                .formatted(account));
        created(me, "/api/v1/finance/goals", "{\"name\":\"Viagem\",\"targetCents\":1000,\"targetDate\":\"%s\"}"
                .formatted(TODAY.plusDays(10)));
        created(me, "/api/v1/goals", ("{\"name\":\"Certificado\",\"category\":\"personal\",\"icon\":\"plane\","
                        + "\"progressMode\":\"manual\",\"targetDate\":\"%s\"}")
                .formatted(TODAY.plusDays(3)));

        String body = list(me);

        assertThat(titles(body))
                .containsExactlyInAnyOrder(
                        "Entregar relatório", "Ligar hoje", "Dentista", "Aula de inglês", "Ler", "Aluguel",
                        "Viagem", "Certificado");
        assertThat(JsonPath.<List<String>>read(body, "$.items[?(@.title=='Aula de inglês')].type"))
                .containsExactly("english");
        assertThat(JsonPath.<Integer>read(body, "$.unread")).isEqualTo(8);
        // Nenhum valor em dinheiro sai nos avisos.
        assertThat(body).doesNotContain("100000", "Cents");
    }

    @Test
    void readAndDismissedNoticesStayThatWay() throws Exception {
        TestSession me = registerUser();
        task(me, "Uma", TODAY);
        task(me, "Outra", TODAY);
        String body = list(me);

        send(me, put(BASE + "/state"), mark(keyOf(body, "Uma"), "dismissed")).andExpect(status().isNoContent());
        send(me, put(BASE + "/state"), mark(keyOf(body, "Outra"), "read")).andExpect(status().isNoContent());
        // Repetir não é erro, e "lido" não traz de volta o que foi dispensado.
        send(me, put(BASE + "/state"), mark(keyOf(body, "Uma"), "read")).andExpect(status().isNoContent());

        String after = list(me);
        assertThat(titles(after)).containsExactly("Outra");
        assertThat(JsonPath.<Integer>read(after, "$.unread")).isZero();
    }

    @Test
    void readAllClearsTheCounter() throws Exception {
        TestSession me = registerUser();
        task(me, "Uma", TODAY);
        task(me, "Outra", TODAY.minusDays(1));

        send(me, post(BASE + "/read-all"), "").andExpect(status().isNoContent());

        String body = list(me);
        assertThat(titles(body)).hasSize(2);
        assertThat(JsonPath.<Integer>read(body, "$.unread")).isZero();
    }

    @Test
    void nobodySeesOrMarksAnotherPersonsNotices() throws Exception {
        TestSession me = registerUser();
        TestSession other = registerUser();
        task(me, "Segredo meu", TODAY);
        String key = keyOf(list(me), "Segredo meu");

        assertThat(titles(list(other))).isEmpty();
        send(other, put(BASE + "/state"), mark(key, "dismissed")).andExpect(status().isNotFound());
        send(other, post(BASE + "/read-all"), "").andExpect(status().isNoContent());

        assertThat(JsonPath.<Integer>read(list(me), "$.unread")).isEqualTo(1);
        assertThat(jdbc.queryForObject(
                        "SELECT count(*) FROM notification_states WHERE user_id = ?",
                        Integer.class,
                        UUID.fromString(other.userId())))
                .isZero();
    }

    @Test
    void refusesUnknownKeysAndInvalidBodies() throws Exception {
        TestSession me = registerUser();
        send(me, put(BASE + "/state"), mark("task:inventado:2026-01-01", "read")).andExpect(status().isNotFound());
        send(me, put(BASE + "/state"), mark("x".repeat(81), "read")).andExpect(status().isBadRequest());
        send(me, put(BASE + "/state"), mark("x", "apagado")).andExpect(status().isBadRequest());
        send(me, put(BASE + "/state"), "{\"key\":\"x\"}").andExpect(status().isBadRequest());
    }

    @Test
    void preferencesStartEnabledAndBelongToEachPerson() throws Exception {
        TestSession me = registerUser();
        TestSession other = registerUser();
        task(me, "Uma", TODAY);
        send(me, get(BASE + "/preferences"), "")
                .andExpect(jsonPath("$.tasks").value(true))
                .andExpect(jsonPath("$.dayStart").value("00:00"));

        send(me, put(BASE + "/preferences"), preferences(false, "07:30"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.dayStart").value("07:30"));

        assertThat(titles(list(me))).isEmpty();
        send(me, get(BASE + "/preferences"), "").andExpect(jsonPath("$.tasks").value(false));
        send(other, get(BASE + "/preferences"), "").andExpect(jsonPath("$.tasks").value(true));
    }

    @Test
    void refusesIncompleteOrUnknownPreferences() throws Exception {
        TestSession me = registerUser();
        send(me, put(BASE + "/preferences"), "{\"tasks\":true}").andExpect(status().isBadRequest());
        send(me, put(BASE + "/preferences"), preferences(true, "25:00")).andExpect(status().isBadRequest());
        send(me, put(BASE + "/preferences"), preferences(true, "08:00").replace("}", ",\"userId\":\"x\"}"))
                .andExpect(status().isBadRequest());
    }
}
