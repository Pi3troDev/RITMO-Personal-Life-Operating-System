package br.com.pietroalves.dev.ritmo.performance;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import br.com.pietroalves.dev.ritmo.support.IntegrationTest;
import com.jayway.jsonpath.JsonPath;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

/** O desempenho contra o banco de verdade. O fuso padrão do usuário é o de São Paulo. */
class PerformanceApiIT extends IntegrationTest {

    private static final ZoneId ZONE = ZoneId.of("America/Sao_Paulo");

    private final LocalDate today = LocalDate.now(ZONE);

    private String send(TestSession user, MockHttpServletRequestBuilder request, String json) throws Exception {
        return mvc.perform(request
                        .header(HttpHeaders.AUTHORIZATION, user.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json))
                .andExpect(status().is2xxSuccessful())
                .andReturn().getResponse().getContentAsString();
    }

    private String column(TestSession user, String category) throws Exception {
        String board = mvc.perform(get("/api/v1/boards/default").header(HttpHeaders.AUTHORIZATION, user.bearer()))
                .andReturn().getResponse().getContentAsString();
        List<String> ids = JsonPath.read(board, "$.columns[?(@.statusCategory=='" + category + "')].id");
        return ids.get(0);
    }

    private String doneTask(TestSession user, String title, String extra) throws Exception {
        String json = "{\"title\":\"" + title + "\",\"columnId\":\"" + column(user, "done") + "\"" + extra + "}";
        return JsonPath.read(send(user, post("/api/v1/tasks"), json), "$.id");
    }

    private ResultActions week(TestSession user) throws Exception {
        return mvc.perform(get("/api/v1/performance?from=" + today.minusDays(6) + "&to=" + today)
                        .header(HttpHeaders.AUTHORIZATION, user.bearer()))
                .andExpect(status().isOk());
    }

    @Test
    void countsWhatWasDoneEvenAfterTheTaskIsDeleted() throws Exception {
        TestSession me = registerUser();
        TestSession other = registerUser();
        String json = "{\"name\":\"Projeto X\",\"color\":\"trabalho\",\"icon\":\"briefcase\"}";
        String area = JsonPath.read(send(me, post("/api/v1/areas"), json), "$.id");
        String kept = doneTask(me, "Fica", ",\"areaId\":\"" + area + "\",\"estimateMinutes\":40");
        String removed = doneTask(me, "Vai ser excluída", "");
        String reopened = doneTask(me, "Vai ser reaberta", "");

        mvc.perform(delete("/api/v1/tasks/" + removed).header(HttpHeaders.AUTHORIZATION, me.bearer()))
                .andExpect(status().isNoContent());
        send(me, patch("/api/v1/tasks/" + reopened + "/move"),
                "{\"columnId\":\"" + column(me, "todo") + "\"}");

        week(me)
                .andExpect(jsonPath("$.days.length()").value(7))
                .andExpect(jsonPath("$.days[6].date").value(today.toString()))
                .andExpect(jsonPath("$.days[6].tasksDone").value(2))
                .andExpect(jsonPath("$.areas.length()").value(2))
                .andExpect(jsonPath("$.areas[0].areaId").value(area))
                .andExpect(jsonPath("$.areas[0].minutes").value(40))
                .andExpect(jsonPath("$.previousTasksDone").value(0));
        week(other).andExpect(jsonPath("$.days[6].tasksDone").value(0)).andExpect(jsonPath("$.areas").isEmpty());

        // Editar a concluída atualiza a área no histórico.
        send(me, put("/api/v1/tasks/" + kept), "{\"title\":\"Fica\"}");
        week(me).andExpect(jsonPath("$.areas.length()").value(1)).andExpect(jsonPath("$.areas[0].tasksDone").value(2));
    }

    @Test
    void bringsEventsAndMoodOfEachDay() throws Exception {
        TestSession me = registerUser();
        String noon = today.atTime(12, 0).atZone(ZONE).toInstant().toString();
        String one = today.atTime(13, 0).atZone(ZONE).toInstant().toString();
        send(me, post("/api/v1/events"), "{\"title\":\"Almoço\",\"start\":\"" + noon + "\",\"end\":\"" + one + "\"}");
        send(me, put("/api/v1/day/" + today + "/reflection"),
                "{\"accomplished\":\"\",\"pending\":\"\",\"learned\":\"\",\"improve\":\"\",\"mood\":\"great\"}");

        week(me)
                .andExpect(jsonPath("$.days[6].events").value(1))
                .andExpect(jsonPath("$.days[6].mood").value("great"))
                .andExpect(jsonPath("$.days[0].mood").doesNotExist());
    }

    @Test
    void refusesPeriodsTooLongAndAnonymousCalls() throws Exception {
        TestSession me = registerUser();

        mvc.perform(get("/api/v1/performance?from=2026-01-01&to=2026-12-31")
                        .header(HttpHeaders.AUTHORIZATION, me.bearer()))
                .andExpect(status().isBadRequest());
        mvc.perform(get("/api/v1/performance?from=2026-01-01&to=2026-01-07")).andExpect(status().isUnauthorized());
    }
}
