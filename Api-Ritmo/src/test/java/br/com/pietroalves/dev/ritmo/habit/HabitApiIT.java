package br.com.pietroalves.dev.ritmo.habit;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import br.com.pietroalves.dev.ritmo.support.IntegrationTest;
import com.jayway.jsonpath.JsonPath;
import java.time.LocalDate;
import java.time.ZoneId;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

/** Hábitos contra o banco de verdade. O fuso padrão do usuário é o de São Paulo. */
class HabitApiIT extends IntegrationTest {

    private static final String EVERY_DAY = "[0,1,2,3,4,5,6]";

    private final LocalDate today = LocalDate.now(ZoneId.of("America/Sao_Paulo"));

    private ResultActions send(TestSession user, MockHttpServletRequestBuilder request, String json) throws Exception {
        return mvc.perform(request
                .header(HttpHeaders.AUTHORIZATION, user.bearer())
                .contentType(MediaType.APPLICATION_JSON)
                .content(json));
    }

    private ResultActions read(TestSession user, String path) throws Exception {
        return mvc.perform(get(path).header(HttpHeaders.AUTHORIZATION, user.bearer())).andExpect(status().isOk());
    }

    private static String habit(String name, String extra) {
        return "{\"name\":\"" + name + "\",\"icon\":\"book\",\"weekdays\":" + EVERY_DAY + extra + "}";
    }

    private String create(TestSession user, String json) throws Exception {
        String body = send(user, post("/api/v1/habits"), json)
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.id");
    }

    private ResultActions mark(TestSession user, String id, LocalDate day, String json) throws Exception {
        return send(user, put("/api/v1/habits/" + id + "/checkins/" + day), json);
    }

    @Test
    void marksDaysCountsStreaksAndShowsUpInTheDay() throws Exception {
        TestSession me = registerUser();
        String id = create(me, habit("Ler", ",\"color\":\"amber\",\"suggestedTime\":\"21:30\""));

        mark(me, id, today, "{\"status\":\"done\"}").andExpect(status().isOk());
        mark(me, id, today.minusDays(1), "{\"status\":\"done\"}").andExpect(status().isOk());

        read(me, "/api/v1/habits")
                .andExpect(jsonPath("$[0].color").value("amber"))
                .andExpect(jsonPath("$[0].suggestedTime").value("21:30"))
                .andExpect(jsonPath("$[0].weekdays.length()").value(7))
                .andExpect(jsonPath("$[0].stats.currentStreak").value(2));
        read(me, "/api/v1/habits/checkins?from=" + today.minusDays(6) + "&to=" + today)
                .andExpect(jsonPath("$.length()").value(2));
        read(me, "/api/v1/day")
                .andExpect(jsonPath("$.items[0].kind").value("habit"))
                .andExpect(jsonPath("$.items[0].status").value("done"))
                .andExpect(jsonPath("$.summary.habitsScheduled").value(1))
                .andExpect(jsonPath("$.summary.habitsDone").value(1))
                .andExpect(jsonPath("$.summary.tasksDone").value(0))
                .andExpect(jsonPath("$.summary.completionRate").value(1.0));

        mvc.perform(delete("/api/v1/habits/" + id + "/checkins/" + today)
                        .header(HttpHeaders.AUTHORIZATION, me.bearer()))
                .andExpect(status().isNoContent());
        read(me, "/api/v1/day").andExpect(jsonPath("$.items[0].status").value("pending"));
    }

    @Test
    void aQuantityIsDoneOnlyWhenItReachesTheTarget() throws Exception {
        TestSession me = registerUser();
        String target = ",\"targetType\":\"quantity\",\"targetValue\":8,\"targetUnit\":\"copos\"";
        String id = create(me, habit("Água", target));

        mark(me, id, today, "{\"status\":\"done\",\"value\":5}")
                .andExpect(jsonPath("$.status").value("partial"))
                .andExpect(jsonPath("$.value").value(5));
        mark(me, id, today, "{\"status\":\"done\",\"value\":8}").andExpect(jsonPath("$.status").value("done"));
        mark(me, id, today, "{\"status\":\"done\"}").andExpect(jsonPath("$.value").value(8));
        mark(me, id, today, "{\"status\":\"skipped\",\"value\":3}")
                .andExpect(jsonPath("$.status").value("skipped"))
                .andExpect(jsonPath("$.value").doesNotExist());
    }

    @Test
    void pausingRemovesItFromTheDay() throws Exception {
        TestSession me = registerUser();
        String id = create(me, habit("Ler", ""));

        send(me, put("/api/v1/habits/" + id), habit("Ler", ",\"status\":\"paused\""))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("paused"))
                .andExpect(jsonPath("$.schedule.length()").value(1))
                .andExpect(jsonPath("$.schedule[0].from").value(today.toString()))
                .andExpect(jsonPath("$.schedule[0].weekdays").isEmpty());
        read(me, "/api/v1/day").andExpect(jsonPath("$.items.length()").value(0));

        send(me, put("/api/v1/habits/" + id), habit("Ler mais", ",\"status\":\"active\""))
                .andExpect(jsonPath("$.name").value("Ler mais"));
        read(me, "/api/v1/day").andExpect(jsonPath("$.items.length()").value(1));
    }

    @Test
    void refusesBadInput() throws Exception {
        TestSession me = registerUser();
        String id = create(me, habit("Ler", ""));

        send(me, post("/api/v1/habits"), "{\"name\":\"x\",\"icon\":\"book\",\"weekdays\":[]}")
                .andExpect(status().isBadRequest());
        send(me, post("/api/v1/habits"), "{\"name\":\"x\",\"icon\":\"<svg>\",\"weekdays\":[1]}")
                .andExpect(status().isBadRequest());
        send(me, post("/api/v1/habits"), habit("x", ",\"targetType\":\"quantity\""))
                .andExpect(status().isBadRequest());
        mark(me, id, today.plusDays(1), "{\"status\":\"done\"}").andExpect(status().isBadRequest());
        mvc.perform(get("/api/v1/habits/checkins?from=2020-01-01&to=2026-01-01")
                        .header(HttpHeaders.AUTHORIZATION, me.bearer()))
                .andExpect(status().isBadRequest());
        mvc.perform(get("/api/v1/habits")).andExpect(status().isUnauthorized());
    }

    @Test
    void nobodyElseCanSeeOrChangeMyHabit() throws Exception {
        TestSession me = registerUser();
        TestSession other = registerUser();
        String id = create(me, habit("Meu", ""));
        mark(me, id, today, "{\"status\":\"done\"}").andExpect(status().isOk());

        read(other, "/api/v1/habits").andExpect(jsonPath("$").isEmpty());
        read(other, "/api/v1/habits/checkins?from=" + today + "&to=" + today).andExpect(jsonPath("$").isEmpty());
        send(other, put("/api/v1/habits/" + id), habit("Roubado", "")).andExpect(status().isNotFound());
        mark(other, id, today, "{\"status\":\"skipped\"}").andExpect(status().isNotFound());
        send(other, delete("/api/v1/habits/" + id + "/checkins/" + today), "").andExpect(status().isNotFound());
        send(other, delete("/api/v1/habits/" + id), "").andExpect(status().isNotFound());
        send(me, delete("/api/v1/habits/" + id), "").andExpect(status().isNoContent());
    }
}
