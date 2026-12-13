package br.com.pietroalves.dev.ritmo.day;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import br.com.pietroalves.dev.ritmo.support.IntegrationTest;
import com.jayway.jsonpath.JsonPath;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.stream.Collectors;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.ResultActions;

/** O Meu Dia contra o banco de verdade. O fuso padrão do usuário é o de São Paulo. */
class DayApiIT extends IntegrationTest {

    private static final ZoneId ZONE = ZoneId.of("America/Sao_Paulo");

    private final LocalDate today = LocalDate.now(ZONE);

    private String create(TestSession user, String path, String json) throws Exception {
        String response = mvc.perform(post(path)
                        .header(HttpHeaders.AUTHORIZATION, user.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(response, "$.id");
    }

    private String task(TestSession user, String title, String extra) throws Exception {
        return create(user, "/api/v1/tasks", "{\"title\":\"" + title + "\"" + extra + "}");
    }

    private ResultActions day(TestSession user, String query) throws Exception {
        return mvc.perform(get("/api/v1/day" + query).header(HttpHeaders.AUTHORIZATION, user.bearer()))
                .andExpect(status().isOk());
    }

    private ResultActions focus(TestSession user, List<String> ids) throws Exception {
        String list = ids.stream().map(id -> "\"" + id + "\"").collect(Collectors.joining(","));
        return mvc.perform(put("/api/v1/day/" + today + "/focus")
                .header(HttpHeaders.AUTHORIZATION, user.bearer())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"taskIds\":[" + list + "]}"));
    }

    @Test
    void bringsTogetherEventsTasksOfTheDayAndWhatIsOverdue() throws Exception {
        TestSession me = registerUser();
        String noon = today.atTime(12, 0).atZone(ZONE).toInstant().toString();
        String one = today.atTime(13, 0).atZone(ZONE).toInstant().toString();
        create(me, "/api/v1/events", "{\"title\":\"Almoço\",\"start\":\"" + noon + "\",\"end\":\"" + one + "\"}");
        task(me, "Para hoje", ",\"dueDate\":\"" + today + "\",\"estimateMinutes\":45");
        task(me, "Ficou para trás", ",\"dueDate\":\"" + today.minusDays(3) + "\"");
        task(me, "Só na semana que vem", ",\"dueDate\":\"" + today.plusDays(7) + "\"");
        task(me, "Sem data", "");

        day(me, "")
                .andExpect(jsonPath("$.date").value(today.toString()))
                .andExpect(jsonPath("$.items.length()").value(3))
                .andExpect(jsonPath("$.items[0].title").value("Almoço"))
                .andExpect(jsonPath("$.items[0].kind").value("event"))
                .andExpect(jsonPath("$.items[?(@.title == 'Ficou para trás')].overdue").value(true))
                .andExpect(jsonPath("$.items[?(@.title == 'Para hoje')].overdue").value(false))
                .andExpect(jsonPath("$.summary.eventsCount").value(1))
                .andExpect(jsonPath("$.summary.tasksPending").value(2))
                .andExpect(jsonPath("$.summary.plannedMinutes").value(105))
                .andExpect(jsonPath("$.summary.capacityMinutes").value(360));

        // Em outro dia, as atrasadas não aparecem.
        day(me, "?date=" + today.plusDays(7)).andExpect(jsonPath("$.items.length()").value(1));
    }

    @Test
    void theFocusIsSavedInOrderAndReplaced() throws Exception {
        TestSession me = registerUser();
        String a = task(me, "A", "");
        String b = task(me, "B", "");

        focus(me, List.of(b, a)).andExpect(status().isOk())
                .andExpect(jsonPath("$.focusTaskIds[0]").value(b))
                .andExpect(jsonPath("$.focusTaskIds[1]").value(a))
                // Tarefa sem data entra no dia por estar no foco.
                .andExpect(jsonPath("$.items.length()").value(2))
                .andExpect(jsonPath("$.items[0].isFocus").value(true));

        focus(me, List.of(a, a)).andExpect(status().isOk()).andExpect(jsonPath("$.focusTaskIds.length()").value(1));
        focus(me, List.of()).andExpect(status().isOk()).andExpect(jsonPath("$.items.length()").value(0));
    }

    private ResultActions reflect(TestSession user, String learned, String mood) throws Exception {
        String json = "{\"accomplished\":\"\",\"pending\":\"\",\"learned\":\"" + learned
                + "\",\"improve\":\"\",\"mood\":" + mood + "}";
        return mvc.perform(put("/api/v1/day/" + today + "/reflection")
                .header(HttpHeaders.AUTHORIZATION, user.bearer())
                .contentType(MediaType.APPLICATION_JSON)
                .content(json));
    }

    @Test
    void keepsOneReflectionPerDayVisibleOnlyToItsOwner() throws Exception {
        TestSession me = registerUser();
        TestSession other = registerUser();

        reflect(me, "Flyway", "\"good\"").andExpect(status().isOk()).andExpect(jsonPath("$.mood").value("good"));
        reflect(me, "Flyway e testes", "null").andExpect(status().isOk());

        day(me, "")
                .andExpect(jsonPath("$.reflection.learned").value("Flyway e testes"))
                .andExpect(jsonPath("$.reflection.mood").doesNotExist());
        day(other, "").andExpect(jsonPath("$.reflection").doesNotExist());
        reflect(me, "x", "\"euforico\"").andExpect(status().isBadRequest());
        reflect(me, "x".repeat(4001), "null").andExpect(status().isBadRequest());
    }

    @Test
    void refusesMoreThanThreeAndOtherPeoplesTasks() throws Exception {
        TestSession me = registerUser();
        TestSession other = registerUser();
        String theirs = task(other, "Dela", ",\"dueDate\":\"" + today + "\"");
        String mine = task(me, "Minha", "");

        focus(me, List.of(mine, mine, mine, mine)).andExpect(status().isBadRequest());
        focus(me, List.of(theirs)).andExpect(status().isNotFound());
        day(me, "").andExpect(jsonPath("$.items.length()").value(0));
        mvc.perform(get("/api/v1/day")).andExpect(status().isUnauthorized());
    }
}
