package br.com.pietroalves.dev.ritmo.english;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import java.sql.Date;
import java.time.LocalDate;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.ResultActions;

/** Prática contra o banco de verdade. */
class EnglishPracticeApiIT extends EnglishApiTest {

    private String period(LocalDate from, LocalDate to) {
        return PRACTICE + "?from=" + from + "&to=" + to;
    }

    @Test
    void registersListsEditsAndDeletes() throws Exception {
        TestSession me = registerUser();

        create(me, PRACTICE, "{\"date\":\"" + today + "\",\"skill\":\"listening\",\"minutes\":25,\"note\":\"Podcast\"}")
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.date").value(today.toString()))
                .andExpect(jsonPath("$.skill").value("listening"))
                .andExpect(jsonPath("$.minutes").value(25))
                .andExpect(jsonPath("$.note").value("Podcast"))
                .andExpect(jsonPath("$.createdAt").isNotEmpty());
        String id = practice(me, today.minusDays(2), "reading", 10);

        read(me, period(today.minusDays(10), today))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].skill").value("listening")) // o mais recente primeiro
                .andExpect(jsonPath("$[0].note").value("Podcast"))
                .andExpect(jsonPath("$[1].id").value(id))
                .andExpect(jsonPath("$[1].note").value(""));
        read(me, period(today.minusDays(1), today)).andExpect(jsonPath("$.length()").value(1));

        // O PUT troca tudo: a nota some quando não vem.
        replace(me, PRACTICE + "/" + id,
                        "{\"date\":\"" + today.minusDays(3) + "\",\"skill\":\"speaking\",\"minutes\":40}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.date").value(today.minusDays(3).toString()))
                .andExpect(jsonPath("$.skill").value("speaking"))
                .andExpect(jsonPath("$.minutes").value(40));

        remove(me, PRACTICE + "/" + id).andExpect(status().isNoContent());
        remove(me, PRACTICE + "/" + id).andExpect(status().isNotFound());
        read(me, period(today.minusDays(10), today)).andExpect(jsonPath("$.length()").value(1));
    }

    @Test
    void refusesInvalidPractice() throws Exception {
        TestSession me = registerUser();
        String day = "\"date\":\"" + today + "\"";

        for (String body : new String[] {
                "{" + day + ",\"minutes\":10}",
                "{" + day + ",\"skill\":\"dancing\",\"minutes\":10}",
                "{" + day + ",\"skill\":\"reading\"}",
                "{" + day + ",\"skill\":\"reading\",\"minutes\":0}",
                "{" + day + ",\"skill\":\"reading\",\"minutes\":601}",
                "{" + day + ",\"skill\":\"reading\",\"minutes\":-5}",
                "{" + day + ",\"skill\":\"reading\",\"minutes\":10,\"note\":\"" + "n".repeat(301) + "\"}",
                "{" + day + ",\"skill\":\"reading\",\"minutes\":10,\"note\":\"a\\u0000b\"}",
                "{" + day + ",\"skill\":\"reading\",\"minutes\":10,\"userId\":\"" + UUID.randomUUID() + "\"}",
                "{\"skill\":\"reading\",\"minutes\":10}",
                "{\"date\":\"ontem\",\"skill\":\"reading\",\"minutes\":10}",
                "{\"date\":\"+999999999-01-01\",\"skill\":\"reading\",\"minutes\":10}",
                "{\"date\":\"1999-12-31\",\"skill\":\"reading\",\"minutes\":10}"}) {
            create(me, PRACTICE, body).andExpect(status().isBadRequest());
        }
        assertThat(rows("english_practice", me)).isZero();
    }

    @Test
    void acceptsTheLimitsOfMinutesAndNote() throws Exception {
        TestSession me = registerUser();

        create(me, PRACTICE, "{\"date\":\"" + today + "\",\"skill\":\"writing\",\"minutes\":1,\"note\":\""
                        + "n".repeat(300) + "\"}")
                .andExpect(status().isCreated());
        create(me, PRACTICE, "{\"date\":\"" + today + "\",\"skill\":\"writing\",\"minutes\":600}")
                .andExpect(status().isCreated());
    }

    @Test
    void theFutureIsRefusedOnCreateAndUpdate() throws Exception {
        TestSession me = registerUser();
        String id = practice(me, today, "reading", 10);

        create(me, PRACTICE, "{\"date\":\"" + today.plusDays(1) + "\",\"skill\":\"reading\",\"minutes\":10}")
                .andExpect(status().isBadRequest());
        replace(me, PRACTICE + "/" + id,
                        "{\"date\":\"" + today.plusDays(1) + "\",\"skill\":\"reading\",\"minutes\":10}")
                .andExpect(status().isBadRequest());
        read(me, PRACTICE + "/" + id).andExpect(status().isMethodNotAllowed());
    }

    @Test
    void thePeriodHasOneToFourHundredDays() throws Exception {
        TestSession me = registerUser();
        LocalDate from = today.minusDays(399);

        read(me, period(from, today)).andExpect(status().isOk());
        read(me, period(today, today)).andExpect(status().isOk());
        read(me, period(from.minusDays(1), today)).andExpect(status().isBadRequest());
        read(me, period(today, today.minusDays(1))).andExpect(status().isBadRequest());
        read(me, PRACTICE + "?from=" + today).andExpect(status().isBadRequest());
        read(me, PRACTICE + "?to=" + today).andExpect(status().isBadRequest());
        read(me, PRACTICE).andExpect(status().isBadRequest());
        read(me, PRACTICE + "?from=x&to=y").andExpect(status().isBadRequest());
        read(me, PRACTICE + "?from=+999999999-01-01&to=+999999999-01-02").andExpect(status().isBadRequest());
    }

    @Test
    void stopsAtSixtyPracticesPerDay() throws Exception {
        TestSession me = registerUser();
        jdbc.update("""
                insert into english_practice (user_id, day, skill, minutes)
                select ?, ?::date, 'reading', 1 from generate_series(1, 60)""",
                UUID.fromString(me.userId()), Date.valueOf(today));
        String other = practice(me, today.minusDays(1), "reading", 5);
        String body = "{\"date\":\"" + today + "\",\"skill\":\"reading\",\"minutes\":10}";

        create(me, PRACTICE, body).andExpect(status().isConflict());
        // Mudar uma prática de outro dia para o dia cheio também estoura.
        replace(me, PRACTICE + "/" + other, body).andExpect(status().isConflict());
        // Outro dia segue livre, e editar dentro do próprio dia cheio é permitido.
        practice(me, today.minusDays(2), "reading", 5);
        String inside = firstId(read(me, period(today, today)));
        replace(me, PRACTICE + "/" + inside, body).andExpect(status().isOk());
        assertThat(rows("english_practice", me)).isEqualTo(62);
    }

    private static String firstId(ResultActions actions) throws Exception {
        return JsonPath.read(actions.andReturn().getResponse().getContentAsString(), "$[0].id");
    }

    @Test
    void usersNeverSeeOrTouchEachOthersPractice() throws Exception {
        TestSession me = registerUser();
        TestSession intruder = registerUser();
        String id = practice(me, today, "reading", 10);
        String body = "{\"date\":\"" + today + "\",\"skill\":\"speaking\",\"minutes\":99}";

        read(intruder, period(today.minusDays(5), today)).andExpect(jsonPath("$").isEmpty());
        replace(intruder, PRACTICE + "/" + id, body).andExpect(status().isNotFound());
        remove(intruder, PRACTICE + "/" + id).andExpect(status().isNotFound());
        read(me, period(today.minusDays(5), today))
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].skill").value("reading"))
                .andExpect(jsonPath("$[0].minutes").value(10));
    }
}
