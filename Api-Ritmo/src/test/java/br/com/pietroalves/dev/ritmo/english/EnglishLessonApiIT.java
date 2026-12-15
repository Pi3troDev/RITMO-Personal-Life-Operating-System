package br.com.pietroalves.dev.ritmo.english;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.sql.Date;
import java.time.LocalDate;
import java.util.UUID;
import org.junit.jupiter.api.Test;

/** Registro de aulas contra o banco de verdade. */
class EnglishLessonApiIT extends EnglishApiTest {

    private static String lesson(LocalDate date, String extra) {
        return "{\"date\":\"" + date + "\",\"title\":\"Conversação\",\"minutes\":50" + extra + "}";
    }

    private static String ref(String eventRef) {
        return ",\"eventRef\":\"" + eventRef + "\"";
    }

    private static String period(LocalDate from, LocalDate to) {
        return CLASSES + "?from=" + from + "&to=" + to;
    }

    @Test
    void registersWhatWasLearned() throws Exception {
        TestSession me = registerUser();

        create(me, CLASSES, "{\"date\":\"" + today + "\",\"title\":\"  Aula com a Ana \",\"minutes\":45,"
                        + "\"eventRef\":\" google-123 \",\"learned\":\"Present perfect\","
                        + "\"mistakes\":\"Falei erro\","
                        + "\"nextSteps\":\"Revisar phrasal verbs\",\"rating\":4}")
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.date").value(today.toString()))
                .andExpect(jsonPath("$.title").value("Aula com a Ana"))
                .andExpect(jsonPath("$.minutes").value(45))
                .andExpect(jsonPath("$.eventRef").value("google-123"))
                .andExpect(jsonPath("$.learned").value("Present perfect"))
                .andExpect(jsonPath("$.mistakes").value("Falei erro"))
                .andExpect(jsonPath("$.nextSteps").value("Revisar phrasal verbs"))
                .andExpect(jsonPath("$.rating").value(4))
                .andExpect(jsonPath("$.createdAt").isNotEmpty());
        create(me, CLASSES, lesson(today, ""))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.eventRef").value((Object) null))
                .andExpect(jsonPath("$.learned").value(""))
                .andExpect(jsonPath("$.mistakes").value(""))
                .andExpect(jsonPath("$.nextSteps").value(""))
                .andExpect(jsonPath("$.rating").value((Object) null));
    }

    @Test
    void theSameEventOnTheSameDayIsRegisteredOnlyOnce() throws Exception {
        TestSession me = registerUser();
        TestSession other = registerUser();
        String id = idOf(me, CLASSES, lesson(today, ref("evt-1")));

        create(me, CLASSES, lesson(today, ref("evt-1"))).andExpect(status().isConflict());
        create(me, CLASSES, lesson(today, ref(" evt-1 "))).andExpect(status().isConflict());
        // Outro dia (evento recorrente), outro evento e outro usuário podem.
        create(me, CLASSES, lesson(today.minusDays(7), ref("evt-1"))).andExpect(status().isCreated());
        create(me, CLASSES, lesson(today, ref("evt-2"))).andExpect(status().isCreated());
        create(other, CLASSES, lesson(today, ref("evt-1"))).andExpect(status().isCreated());
        // Sem evento (ou em branco), pode repetir à vontade.
        create(me, CLASSES, lesson(today, "")).andExpect(status().isCreated());
        create(me, CLASSES, lesson(today, "")).andExpect(status().isCreated());
        create(me, CLASSES, lesson(today, ref("  "))).andExpect(status().isCreated());
        create(me, CLASSES, lesson(today, ref("  "))).andExpect(status().isCreated());

        // Editar a própria aula mantendo o evento não conflita; trocar pelo de outra aula, sim.
        replace(me, CLASSES + "/" + id, lesson(today, ref("evt-1") + ",\"rating\":5"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.rating").value(5));
        replace(me, CLASSES + "/" + id, lesson(today, ref("evt-2"))).andExpect(status().isConflict());
        replace(me, CLASSES + "/" + id, lesson(today.minusDays(7), ref("evt-1"))).andExpect(status().isConflict());
    }

    @Test
    void editingReplacesEveryField() throws Exception {
        TestSession me = registerUser();
        String id = idOf(me, CLASSES, lesson(today, ref("evt") + ",\"learned\":\"x\",\"rating\":3"));

        replace(me, CLASSES + "/" + id, lesson(today.minusDays(1), ""))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.date").value(today.minusDays(1).toString()))
                .andExpect(jsonPath("$.eventRef").value((Object) null))
                .andExpect(jsonPath("$.learned").value(""))
                .andExpect(jsonPath("$.rating").value((Object) null));

        remove(me, CLASSES + "/" + id).andExpect(status().isNoContent());
        remove(me, CLASSES + "/" + id).andExpect(status().isNotFound());
        read(me, CLASSES).andExpect(jsonPath("$").isEmpty());
    }

    @Test
    void refusesInvalidLessons() throws Exception {
        TestSession me = registerUser();
        String day = "\"date\":\"" + today + "\"";

        for (String body : new String[] {
                "{" + day + ",\"minutes\":50}",
                "{" + day + ",\"title\":\"   \",\"minutes\":50}",
                "{" + day + ",\"title\":\"" + "t".repeat(161) + "\",\"minutes\":50}",
                "{" + day + ",\"title\":\"a\"}",
                "{" + day + ",\"title\":\"a\",\"minutes\":0}",
                "{" + day + ",\"title\":\"a\",\"minutes\":301}",
                "{" + day + ",\"title\":\"a\",\"minutes\":50,\"eventRef\":\"" + "e".repeat(121) + "\"}",
                "{" + day + ",\"title\":\"a\",\"minutes\":50,\"learned\":\"" + "l".repeat(2001) + "\"}",
                "{" + day + ",\"title\":\"a\",\"minutes\":50,\"mistakes\":\"" + "m".repeat(2001) + "\"}",
                "{" + day + ",\"title\":\"a\",\"minutes\":50,\"nextSteps\":\"" + "n".repeat(1001) + "\"}",
                "{" + day + ",\"title\":\"a\",\"minutes\":50,\"rating\":0}",
                "{" + day + ",\"title\":\"a\",\"minutes\":50,\"rating\":6}",
                "{" + day + ",\"title\":\"a\",\"minutes\":50,\"learned\":\"a\\u0000b\"}",
                "{" + day + ",\"title\":\"a\",\"minutes\":50,\"userId\":\"" + UUID.randomUUID() + "\"}",
                "{\"title\":\"a\",\"minutes\":50}",
                lesson(today.plusDays(1), ""),
                lesson(LocalDate.parse("1999-12-31"), "")}) {
            create(me, CLASSES, body).andExpect(status().isBadRequest());
        }
        assertThat(rows("english_lessons", me)).isZero();
    }

    @Test
    void acceptsTheLimits() throws Exception {
        TestSession me = registerUser();

        create(me, CLASSES, "{\"date\":\"" + today + "\",\"title\":\"" + "t".repeat(160) + "\",\"minutes\":300,"
                        + "\"eventRef\":\"" + "e".repeat(120) + "\",\"learned\":\"" + "l".repeat(2000)
                        + "\",\"mistakes\":\"" + "m".repeat(2000) + "\",\"nextSteps\":\"" + "n".repeat(1000)
                        + "\",\"rating\":1}")
                .andExpect(status().isCreated());
        create(me, CLASSES, lesson(today, ",\"rating\":5")).andExpect(status().isCreated());
    }

    @Test
    void theFutureIsRefusedOnUpdateToo() throws Exception {
        TestSession me = registerUser();
        String id = idOf(me, CLASSES, lesson(today, ""));

        replace(me, CLASSES + "/" + id, lesson(today.plusDays(1), "")).andExpect(status().isBadRequest());
    }

    @Test
    void listsByPeriodOrTheHundredMostRecent() throws Exception {
        TestSession me = registerUser();
        String old = idOf(me, CLASSES, lesson(today.minusDays(30), ""));
        String middle = idOf(me, CLASSES, lesson(today.minusDays(5), ""));
        String recent = idOf(me, CLASSES, lesson(today, ""));

        read(me, CLASSES)
                .andExpect(jsonPath("$.length()").value(3))
                .andExpect(jsonPath("$[0].id").value(recent))
                .andExpect(jsonPath("$[1].id").value(middle))
                .andExpect(jsonPath("$[2].id").value(old));
        read(me, period(today.minusDays(10), today))
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].id").value(recent))
                .andExpect(jsonPath("$[1].id").value(middle));
        read(me, period(today.minusDays(399), today)).andExpect(jsonPath("$.length()").value(3));
    }

    @Test
    void withoutAPeriodOnlyTheHundredMostRecentComeBack() throws Exception {
        TestSession me = registerUser();
        jdbc.update("""
                insert into english_lessons (user_id, day, title, minutes)
                select ?, ?::date - g, 'aula ' || g, 30 from generate_series(1, 105) g""",
                UUID.fromString(me.userId()), Date.valueOf(today));

        read(me, CLASSES)
                .andExpect(jsonPath("$.length()").value(100))
                .andExpect(jsonPath("$[0].title").value("aula 1"))
                .andExpect(jsonPath("$[99].title").value("aula 100"));
    }

    @Test
    void thePeriodIsAllOrNothingAndUpToFourHundredDays() throws Exception {
        TestSession me = registerUser();

        read(me, CLASSES + "?from=" + today).andExpect(status().isBadRequest());
        read(me, CLASSES + "?to=" + today).andExpect(status().isBadRequest());
        read(me, period(today.minusDays(400), today)).andExpect(status().isBadRequest());
        read(me, period(today, today.minusDays(1))).andExpect(status().isBadRequest());
        read(me, CLASSES + "?from=x&to=y").andExpect(status().isBadRequest());
        read(me, CLASSES + "?from=+999999999-01-01&to=+999999999-01-02").andExpect(status().isBadRequest());
    }

    @Test
    void stopsAtFiveHundredLessons() throws Exception {
        TestSession me = registerUser();
        jdbc.update("""
                insert into english_lessons (user_id, day, title, minutes)
                select ?, ?::date, 'aula', 30 from generate_series(1, 500)""",
                UUID.fromString(me.userId()), Date.valueOf(today));

        create(me, CLASSES, lesson(today, "")).andExpect(status().isConflict());
        assertThat(rows("english_lessons", me)).isEqualTo(500);
    }

    @Test
    void usersNeverSeeOrTouchEachOthersLessons() throws Exception {
        TestSession me = registerUser();
        TestSession intruder = registerUser();
        String id = idOf(me, CLASSES, lesson(today, ref("evt") + ",\"learned\":\"segredo\""));

        read(intruder, CLASSES).andExpect(jsonPath("$").isEmpty());
        read(intruder, period(today.minusDays(5), today)).andExpect(jsonPath("$").isEmpty());
        replace(intruder, CLASSES + "/" + id, lesson(today, "")).andExpect(status().isNotFound());
        remove(intruder, CLASSES + "/" + id).andExpect(status().isNotFound());
        read(me, CLASSES).andExpect(jsonPath("$[0].learned").value("segredo"));
    }
}
