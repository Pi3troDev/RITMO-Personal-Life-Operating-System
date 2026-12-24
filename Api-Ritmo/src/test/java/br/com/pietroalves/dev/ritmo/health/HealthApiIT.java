package br.com.pietroalves.dev.ritmo.health;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import br.com.pietroalves.dev.ritmo.support.IntegrationTest;
import com.jayway.jsonpath.JsonPath;
import java.time.LocalDate;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

/** A Saúde contra o banco de verdade. */
class HealthApiIT extends IntegrationTest {

    private static final String BASE = "/api/v1/health";

    private static final String WALK =
            "{\"type\":\"walk\",\"title\":\"Caminhada\",\"durationMinutes\":30,\"distanceMeters\":2500,\"effort\":2}";
    private static final String LUNCH = "{\"kind\":\"lunch\",\"description\":\"Arroz, feijão e salada\"}";
    private static final String NIGHT = "{\"bedTime\":\"23:30\",\"wakeTime\":\"07:00\",\"quality\":4}";
    private static final String PLAN = "{\"title\":\"Treino A\",\"type\":\"strength\",\"details\":\"Supino 3x10\"}";

    private ResultActions send(TestSession user, MockHttpServletRequestBuilder request, String json) throws Exception {
        return mvc.perform(request
                .header(HttpHeaders.AUTHORIZATION, user.bearer())
                .contentType(MediaType.APPLICATION_JSON)
                .content(json));
    }

    private ResultActions call(TestSession user, MockHttpServletRequestBuilder request) throws Exception {
        return mvc.perform(request.header(HttpHeaders.AUTHORIZATION, user.bearer()));
    }

    private static String read(ResultActions result, String path) throws Exception {
        return JsonPath.read(result.andReturn().getResponse().getContentAsString(), path);
    }

    private LocalDate today(TestSession user) throws Exception {
        return LocalDate.parse(read(call(user, get(BASE + "/today")), "$.date"));
    }

    private static int weekdayOf(LocalDate date) {
        return date.getDayOfWeek().getValue();
    }

    @Test
    void startsEmptyAndWithoutSuggestedGoals() throws Exception {
        TestSession me = registerUser();

        call(me, get(BASE + "/today"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.plan").isEmpty())
                .andExpect(jsonPath("$.sleep").isEmpty())
                .andExpect(jsonPath("$.waterMl").value(0))
                .andExpect(jsonPath("$.workouts.length()").value(0))
                .andExpect(jsonPath("$.meals.length()").value(0))
                .andExpect(jsonPath("$.week.sessions").value(0))
                .andExpect(jsonPath("$.goals.waterGoalMl").isEmpty())
                .andExpect(jsonPath("$.goals.weeklyWorkouts").isEmpty());
        call(me, get(BASE + "/history"))
                .andExpect(jsonPath("$.days.length()").value(0))
                .andExpect(jsonPath("$.weeks.length()").value(8));
    }

    @Test
    void recordsADayAndShowsItInTodayAndHistory() throws Exception {
        TestSession me = registerUser();
        LocalDate today = today(me);

        send(me, put(BASE + "/goals"), "{\"waterGoalMl\":2000,\"weeklyWorkouts\":3}").andExpect(status().isOk());
        send(me, put(BASE + "/plan/" + weekdayOf(today)), PLAN).andExpect(status().isOk());
        send(me, post(BASE + "/workouts"), WALK)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.date").value(today.toString()));
        send(me, post(BASE + "/water"), "{\"amountMl\":250}").andExpect(jsonPath("$.totalMl").value(250));
        send(me, post(BASE + "/water"), "{\"amountMl\":500}").andExpect(jsonPath("$.totalMl").value(750));
        send(me, put(BASE + "/sleep/" + today), NIGHT)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.minutes").value(450));
        send(me, post(BASE + "/meals"), "{\"kind\":\"dinner\",\"description\":\"Sopa\"}");
        send(me, post(BASE + "/meals"), LUNCH).andExpect(status().isCreated());

        call(me, get(BASE + "/today"))
                .andExpect(jsonPath("$.plan.title").value("Treino A"))
                .andExpect(jsonPath("$.workouts[0].distanceMeters").value(2500))
                .andExpect(jsonPath("$.waterMl").value(750))
                .andExpect(jsonPath("$.sleep.bedTime").value("23:30"))
                .andExpect(jsonPath("$.meals[0].kind").value("lunch"))
                .andExpect(jsonPath("$.meals[1].kind").value("dinner"))
                .andExpect(jsonPath("$.week.sessions").value(1))
                .andExpect(jsonPath("$.week.minutes").value(30))
                .andExpect(jsonPath("$.goals.weeklyWorkouts").value(3));
        call(me, get(BASE + "/history?days=7"))
                .andExpect(jsonPath("$.days.length()").value(1))
                .andExpect(jsonPath("$.days[0].waterMl").value(750))
                .andExpect(jsonPath("$.days[0].meals.length()").value(2))
                .andExpect(jsonPath("$.weeks[7].distanceMeters").value(2500));
    }

    @Test
    void correctsAndRemoves() throws Exception {
        TestSession me = registerUser();
        LocalDate today = today(me);
        LocalDate yesterday = today.minusDays(1);

        String workout = read(send(me, post(BASE + "/workouts"), WALK), "$.id");
        send(
                        me,
                        put(BASE + "/workouts/" + workout),
                        "{\"date\":\"" + yesterday + "\",\"type\":\"cardio\","
                                + "\"title\":\"Bike\",\"durationMinutes\":40}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.date").value(yesterday.toString()))
                .andExpect(jsonPath("$.distanceMeters").isEmpty());
        call(me, delete(BASE + "/workouts/" + workout)).andExpect(status().isNoContent());

        String meal = read(send(me, post(BASE + "/meals"), LUNCH), "$.id");
        send(me, put(BASE + "/meals/" + meal), "{\"kind\":\"snack\",\"description\":\"Fruta\"}")
                .andExpect(jsonPath("$.kind").value("snack"))
                .andExpect(jsonPath("$.date").value(today.toString()));
        call(me, delete(BASE + "/meals/" + meal)).andExpect(status().isNoContent());

        send(me, put(BASE + "/sleep/" + today), NIGHT);
        send(me, put(BASE + "/sleep/" + today), "{\"bedTime\":\"22:00\",\"wakeTime\":\"06:00\"}")
                .andExpect(jsonPath("$.minutes").value(480));
        call(me, get(BASE + "/today"))
                .andExpect(jsonPath("$.sleep.bedTime").value("22:00"))
                .andExpect(jsonPath("$.sleep.quality").isEmpty());
        call(me, delete(BASE + "/sleep/" + today)).andExpect(status().isNoContent());

        send(me, put(BASE + "/plan/3"), PLAN);
        send(me, put(BASE + "/plan/3"), "{\"title\":\"Caminhada\",\"type\":\"walk\"}").andExpect(status().isOk());
        call(me, get(BASE + "/plan"))
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].title").value("Caminhada"))
                .andExpect(jsonPath("$[0].details").value(""));
        call(me, delete(BASE + "/plan/3")).andExpect(status().isNoContent());

        // A água nunca fica negativa nem passa do teto.
        send(me, post(BASE + "/water"), "{\"amountMl\":-300}").andExpect(jsonPath("$.totalMl").value(0));
        send(me, post(BASE + "/water"), "{\"amountMl\":5000}");
        send(me, post(BASE + "/water"), "{\"amountMl\":5000}");
        send(me, post(BASE + "/water"), "{\"amountMl\":5000}").andExpect(jsonPath("$.totalMl").value(10000));
        send(me, post(BASE + "/water"), "{\"amountMl\":-250}").andExpect(jsonPath("$.totalMl").value(9750));

        call(me, get(BASE + "/today"))
                .andExpect(jsonPath("$.sleep").isEmpty())
                .andExpect(jsonPath("$.meals.length()").value(0));
    }

    @Test
    void anotherPersonNeverSeesOrTouchesMyData() throws Exception {
        TestSession owner = registerUser();
        TestSession intruder = registerUser();
        LocalDate today = today(owner);
        int weekday = weekdayOf(today);

        send(owner, put(BASE + "/goals"), "{\"waterGoalMl\":2000,\"weeklyWorkouts\":3}");
        send(owner, put(BASE + "/plan/" + weekday), PLAN);
        String workout = read(send(owner, post(BASE + "/workouts"), WALK), "$.id");
        send(owner, post(BASE + "/water"), "{\"amountMl\":500}");
        send(owner, put(BASE + "/sleep/" + today), NIGHT);
        String meal = read(send(owner, post(BASE + "/meals"), LUNCH), "$.id");

        // Leituras: nada do dono aparece.
        call(intruder, get(BASE + "/today"))
                .andExpect(jsonPath("$.plan").isEmpty())
                .andExpect(jsonPath("$.workouts.length()").value(0))
                .andExpect(jsonPath("$.waterMl").value(0))
                .andExpect(jsonPath("$.sleep").isEmpty())
                .andExpect(jsonPath("$.meals.length()").value(0))
                .andExpect(jsonPath("$.week.sessions").value(0))
                .andExpect(jsonPath("$.goals.waterGoalMl").isEmpty());
        call(intruder, get(BASE + "/history")).andExpect(jsonPath("$.days.length()").value(0));
        call(intruder, get(BASE + "/plan")).andExpect(jsonPath("$.length()").value(0));

        // Rotas que apontam para um registro: 404.
        send(intruder, put(BASE + "/workouts/" + workout), WALK).andExpect(status().isNotFound());
        call(intruder, delete(BASE + "/workouts/" + workout)).andExpect(status().isNotFound());
        send(intruder, put(BASE + "/meals/" + meal), LUNCH).andExpect(status().isNotFound());
        call(intruder, delete(BASE + "/meals/" + meal)).andExpect(status().isNotFound());
        call(intruder, delete(BASE + "/sleep/" + today)).andExpect(status().isNotFound());
        call(intruder, delete(BASE + "/plan/" + weekday)).andExpect(status().isNotFound());

        // Rotas que gravam por data ou dia: gravam na conta de quem pediu, sem tocar na do dono.
        send(intruder, put(BASE + "/plan/" + weekday), "{\"title\":\"Outro\",\"type\":\"other\"}");
        send(intruder, put(BASE + "/sleep/" + today), "{\"bedTime\":\"01:00\",\"wakeTime\":\"02:00\"}");
        send(intruder, post(BASE + "/water"), "{\"amountMl\":-500}").andExpect(jsonPath("$.totalMl").value(0));
        send(intruder, post(BASE + "/workouts"), WALK).andExpect(status().isCreated());
        send(intruder, post(BASE + "/meals"), LUNCH).andExpect(status().isCreated());
        send(intruder, put(BASE + "/goals"), "{}").andExpect(status().isOk());

        call(owner, get(BASE + "/today"))
                .andExpect(jsonPath("$.plan.title").value("Treino A"))
                .andExpect(jsonPath("$.workouts.length()").value(1))
                .andExpect(jsonPath("$.waterMl").value(500))
                .andExpect(jsonPath("$.sleep.bedTime").value("23:30"))
                .andExpect(jsonPath("$.meals.length()").value(1))
                .andExpect(jsonPath("$.goals.waterGoalMl").value(2000));
    }

    @Test
    void everyRouteRequiresLogin() throws Exception {
        String id = "00000000-0000-0000-0000-000000000000";
        for (MockHttpServletRequestBuilder request : new MockHttpServletRequestBuilder[] {
            get(BASE + "/today"),
            get(BASE + "/history"),
            get(BASE + "/plan"),
            put(BASE + "/plan/1"),
            delete(BASE + "/plan/1"),
            post(BASE + "/workouts"),
            put(BASE + "/workouts/" + id),
            delete(BASE + "/workouts/" + id),
            post(BASE + "/water"),
            put(BASE + "/sleep/2026-01-01"),
            delete(BASE + "/sleep/2026-01-01"),
            post(BASE + "/meals"),
            put(BASE + "/meals/" + id),
            delete(BASE + "/meals/" + id),
            put(BASE + "/goals")
        }) {
            mvc.perform(request).andExpect(status().isUnauthorized());
        }
    }

    @Test
    void refusesInvalidData() throws Exception {
        TestSession me = registerUser();
        LocalDate today = today(me);
        String future = today.plusDays(1).toString();

        for (String body : new String[] {
            "{}",
            "{\"type\":\"walk\",\"title\":\" \",\"durationMinutes\":30}",
            "{\"type\":\"swim\",\"title\":\"x\",\"durationMinutes\":30}",
            "{\"type\":\"walk\",\"title\":\"x\",\"durationMinutes\":0}",
            "{\"type\":\"walk\",\"title\":\"x\",\"durationMinutes\":30,\"effort\":6}",
            "{\"type\":\"walk\",\"title\":\"x\",\"durationMinutes\":30,\"date\":\"" + future + "\"}",
            "{\"type\":\"walk\",\"title\":\"x\",\"durationMinutes\":30,\"userId\":\"x\"}"
        }) {
            send(me, post(BASE + "/workouts"), body).andExpect(status().isBadRequest());
        }
        send(me, post(BASE + "/water"), "{\"amountMl\":6000}").andExpect(status().isBadRequest());
        send(me, post(BASE + "/meals"), "{\"kind\":\"lunch\",\"description\":\"\"}")
                .andExpect(status().isBadRequest());
        send(me, post(BASE + "/meals"), "{\"kind\":\"lunch\",\"description\":\"" + "a".repeat(501) + "\"}")
                .andExpect(status().isBadRequest());
        send(me, put(BASE + "/sleep/" + future), NIGHT).andExpect(status().isBadRequest());
        send(me, put(BASE + "/sleep/" + today), "{\"bedTime\":\"07:00\",\"wakeTime\":\"07:00\"}")
                .andExpect(status().isBadRequest());
        send(me, put(BASE + "/goals"), "{\"waterGoalMl\":50}").andExpect(status().isBadRequest());
        send(me, put(BASE + "/plan/8"), PLAN).andExpect(status().isNotFound());
        call(me, get(BASE + "/history?days=91")).andExpect(status().isBadRequest());
    }

    @Test
    void limitsHowMuchFitsInOneDay() throws Exception {
        TestSession me = registerUser();
        for (int i = 0; i < 10; i++) {
            send(me, post(BASE + "/workouts"), WALK).andExpect(status().isCreated());
        }
        send(me, post(BASE + "/workouts"), WALK).andExpect(status().isConflict());
    }
}
