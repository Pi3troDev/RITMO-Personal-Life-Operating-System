package br.com.pietroalves.dev.ritmo.goal;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import br.com.pietroalves.dev.ritmo.support.IntegrationTest;
import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

/** Objetivos contra o banco de verdade. */
class GoalApiIT extends IntegrationTest {

    private static final String BASE = "/api/v1/goals";

    private ResultActions send(TestSession user, MockHttpServletRequestBuilder request, String json) throws Exception {
        return mvc.perform(request
                .header(HttpHeaders.AUTHORIZATION, user.bearer())
                .contentType(MediaType.APPLICATION_JSON)
                .content(json));
    }

    private ResultActions read(TestSession user, String path) throws Exception {
        return mvc.perform(get(path).header(HttpHeaders.AUTHORIZATION, user.bearer())).andExpect(status().isOk());
    }

    private static String goal(String name, String extra) {
        return "{\"name\":\"" + name + "\",\"category\":\"personal\",\"icon\":\"plane\"" + extra + "}";
    }

    private static String steps(String name, String extra) {
        return goal(name, ",\"progressMode\":\"milestones\"" + extra);
    }

    private String idOf(ResultActions result) throws Exception {
        return JsonPath.read(result.andReturn().getResponse().getContentAsString(), "$.id");
    }

    private String createHabit(TestSession user) throws Exception {
        String json = "{\"name\":\"Ler\",\"icon\":\"book\",\"weekdays\":[1,2]}";
        return idOf(send(user, post("/api/v1/habits"), json).andExpect(status().isCreated()));
    }

    @Test
    void milestonesDriveTheProgressAndHabitsAndTasksAreLinked() throws Exception {
        TestSession me = registerUser();
        String habit = createHabit(me);
        ResultActions created = send(me, post(BASE), steps(
                        "Intercâmbio",
                        ",\"color\":\"sky\",\"description\":\"Quero ver o mundo\",\"habitIds\":[\"" + habit + "\"]"
                                + ",\"milestones\":[{\"title\":\"Passaporte\"},{\"title\":\"Passagem\"}]"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.progress").value(0))
                .andExpect(jsonPath("$.status").value("active"))
                .andExpect(jsonPath("$.milestones.length()").value(2))
                .andExpect(jsonPath("$.habitIds[0]").value(habit));
        String body = created.andReturn().getResponse().getContentAsString();
        String id = JsonPath.read(body, "$.id");
        String first = JsonPath.read(body, "$.milestones[0].id");

        send(me, patch(BASE + "/" + id + "/milestones/" + first), "{\"done\":true}")
                .andExpect(jsonPath("$.progress").value(50))
                .andExpect(jsonPath("$.milestones[0].completedAt").isNotEmpty());
        send(me, post(BASE + "/" + id + "/milestones"), "{\"title\":\"Seguro\",\"dueDate\":\"2027-03-01\"}")
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.milestones[2].position").value(2))
                .andExpect(jsonPath("$.progress").value(33));
        send(me, post("/api/v1/tasks"), "{\"title\":\"Tirar foto\",\"goalId\":\"" + id + "\"}")
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.goalId").value(id));

        read(me, BASE).andExpect(jsonPath("$[0].openTaskCount").value(1));
        read(me, "/api/v1/habits").andExpect(jsonPath("$[0].goalId").value(id));
        read(me, "/api/v1/day").andExpect(jsonPath("$.summary.activeGoals").value(1));

        send(me, delete(BASE + "/" + id + "/milestones/" + first), "").andExpect(status().isNoContent());
        // Apagar o objetivo não apaga o hábito nem a tarefa.
        send(me, delete(BASE + "/" + id), "").andExpect(status().isNoContent());
        read(me, "/api/v1/habits").andExpect(jsonPath("$[0].goalId").doesNotExist());
        read(me, "/api/v1/tasks").andExpect(jsonPath("$.items[0].goalId").doesNotExist());
    }

    @Test
    void aMetricGoalMovesWithTheCurrentValueAndCanBeCompleted() throws Exception {
        TestSession me = registerUser();
        String extra = ",\"progressMode\":\"metric\",\"metric\":{\"kind\":\"money\",\"target\":500000,\"unit\":\"\"}";
        String id = idOf(send(me, post(BASE), goal("Reserva", extra)).andExpect(status().isCreated()));

        send(me, put(BASE + "/" + id + "/progress"), "{\"value\":125000}")
                .andExpect(jsonPath("$.progress").value(25))
                .andExpect(jsonPath("$.metric.current").value(125000.0));
        send(me, put(BASE + "/" + id), goal("Reserva", extra + ",\"status\":\"completed\""))
                .andExpect(jsonPath("$.status").value("completed"))
                .andExpect(jsonPath("$.metric.current").value(125000.0));
    }

    @Test
    void refusesBadInput() throws Exception {
        TestSession me = registerUser();

        send(me, post(BASE), goal("x", ",\"progressMode\":\"metric\"")).andExpect(status().isBadRequest());
        send(me, post(BASE), steps(" ", "")).andExpect(status().isBadRequest());
        send(me, post(BASE), steps("x", ",\"milestones\":[{\"title\":\"\"}]")).andExpect(status().isBadRequest());
        send(me, post(BASE), steps("x", ",\"icon2\":\"a\"")).andExpect(status().isBadRequest());
        mvc.perform(get(BASE)).andExpect(status().isUnauthorized());
    }

    @Test
    void nobodyElseCanTouchMyGoalOrLinkToIt() throws Exception {
        TestSession me = registerUser();
        TestSession other = registerUser();
        String myHabit = createHabit(me);
        String body = send(me, post(BASE), steps("Meu", ",\"milestones\":[{\"title\":\"Um\"}]"))
                .andReturn().getResponse().getContentAsString();
        String id = JsonPath.read(body, "$.id");
        String step = JsonPath.read(body, "$.milestones[0].id");

        read(other, BASE).andExpect(jsonPath("$").isEmpty());
        send(other, put(BASE + "/" + id), steps("Roubado", "")).andExpect(status().isNotFound());
        send(other, put(BASE + "/" + id + "/progress"), "{\"value\":1}").andExpect(status().isNotFound());
        send(other, patch(BASE + "/" + id + "/milestones/" + step), "{\"done\":true}")
                .andExpect(status().isNotFound());
        send(other, post(BASE + "/" + id + "/milestones"), "{\"title\":\"x\"}").andExpect(status().isNotFound());
        send(other, delete(BASE + "/" + id), "").andExpect(status().isNotFound());
        // Nem usar o meu objetivo na tarefa dele, nem o meu hábito no objetivo dele.
        send(other, post("/api/v1/tasks"), "{\"title\":\"x\",\"goalId\":\"" + id + "\"}")
                .andExpect(status().isNotFound());
        send(other, post(BASE), steps("Dele", ",\"habitIds\":[\"" + myHabit + "\"]"))
                .andExpect(status().isNotFound());
        read(other, BASE).andExpect(jsonPath("$").isEmpty());
    }
}
