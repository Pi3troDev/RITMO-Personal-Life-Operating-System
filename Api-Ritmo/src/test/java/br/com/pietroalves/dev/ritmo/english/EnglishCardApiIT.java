package br.com.pietroalves.dev.ritmo.english;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import java.sql.Date;
import java.time.LocalDate;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;

/** Cartões e revisões contra o banco de verdade. */
class EnglishCardApiIT extends EnglishApiTest {

    private static final String VALID = "{\"kind\":\"word\",\"term\":\"Break down\",\"meaning\":\"quebrar\"}";

    @Test
    void createsACardDueTodayWithTheDefaultEase() throws Exception {
        TestSession me = registerUser();

        create(me, CARDS, "{\"kind\":\"phrasal_verb\",\"term\":\"  Break down \",\"meaning\":\" quebrar \","
                        + "\"tags\":[\" work \",\"verbs\"]}")
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNotEmpty())
                .andExpect(jsonPath("$.kind").value("phrasal_verb"))
                .andExpect(jsonPath("$.term").value("Break down"))
                .andExpect(jsonPath("$.meaning").value("quebrar"))
                .andExpect(jsonPath("$.example").value(""))
                .andExpect(jsonPath("$.note").value(""))
                .andExpect(jsonPath("$.tags[0]").value("work"))
                .andExpect(jsonPath("$.tags[1]").value("verbs"))
                .andExpect(jsonPath("$.ease").value(2.5))
                .andExpect(jsonPath("$.intervalDays").value(0))
                .andExpect(jsonPath("$.reps").value(0))
                .andExpect(jsonPath("$.lapses").value(0))
                .andExpect(jsonPath("$.dueOn").value(today.toString()))
                .andExpect(jsonPath("$.lastReviewedOn").value((Object) null))
                .andExpect(jsonPath("$.createdAt").isNotEmpty());
    }

    @Test
    void editingKeepsTheReviewProgressAndReplacesEveryField() throws Exception {
        TestSession me = registerUser();
        String id = idOf(me, CARDS, "{\"kind\":\"word\",\"term\":\"Cat\",\"meaning\":\"gato\","
                + "\"example\":\"A cat\",\"note\":\"n\",\"tags\":[\"animals\"]}");
        review(me, id, today, "good");

        replace(me, CARDS + "/" + id, "{\"kind\":\"expression\",\"term\":\"cat\",\"meaning\":\"gata\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.kind").value("expression"))
                .andExpect(jsonPath("$.term").value("cat"))
                .andExpect(jsonPath("$.meaning").value("gata"))
                .andExpect(jsonPath("$.example").value(""))
                .andExpect(jsonPath("$.note").value(""))
                .andExpect(jsonPath("$.tags").isEmpty())
                // o andamento da revisão não muda por aqui
                .andExpect(jsonPath("$.reps").value(1))
                .andExpect(jsonPath("$.intervalDays").value(1))
                .andExpect(jsonPath("$.dueOn").value(today.plusDays(1).toString()))
                .andExpect(jsonPath("$.lastReviewedOn").value(today.toString()));
    }

    @Test
    void deletesACard() throws Exception {
        TestSession me = registerUser();
        String id = card(me, "gone");

        remove(me, CARDS + "/" + id).andExpect(status().isNoContent());

        read(me, CARDS).andExpect(status().isOk()).andExpect(jsonPath("$").isEmpty());
        remove(me, CARDS + "/" + id).andExpect(status().isNotFound());
    }

    @Test
    void theTermIsUniquePerUserIgnoringCase() throws Exception {
        TestSession me = registerUser();
        TestSession other = registerUser();
        String id = idOf(me, CARDS, VALID);

        create(me, CARDS, VALID.replace("Break down", "BREAK DOWN")).andExpect(status().isConflict());
        create(me, CARDS, VALID.replace("Break down", " break down ")).andExpect(status().isConflict());
        // Outro usuário pode ter o mesmo termo.
        create(other, CARDS, VALID).andExpect(status().isCreated());
        // Mudar a caixa do próprio termo é permitido; trocar por o de outro cartão seu, não.
        replace(me, CARDS + "/" + id, VALID.replace("Break down", "break DOWN")).andExpect(status().isOk());
        String second = card(me, "second");
        replace(me, CARDS + "/" + second, VALID).andExpect(status().isConflict());
    }

    @Test
    void refusesInvalidCards() throws Exception {
        TestSession me = registerUser();
        String longTerm = "a".repeat(201);
        String long500 = "a".repeat(501);

        for (String body : new String[] {
                "{\"term\":\"a\",\"meaning\":\"b\"}",
                "{\"kind\":\"idiom\",\"term\":\"a\",\"meaning\":\"b\"}",
                "{\"kind\":\"word\",\"meaning\":\"b\"}",
                "{\"kind\":\"word\",\"term\":\"   \",\"meaning\":\"b\"}",
                "{\"kind\":\"word\",\"term\":\"" + longTerm + "\",\"meaning\":\"b\"}",
                "{\"kind\":\"word\",\"term\":\"a\"}",
                "{\"kind\":\"word\",\"term\":\"a\",\"meaning\":\"" + long500 + "\"}",
                "{\"kind\":\"word\",\"term\":\"a\",\"meaning\":\"b\",\"example\":\"" + long500 + "\"}",
                "{\"kind\":\"word\",\"term\":\"a\",\"meaning\":\"b\",\"note\":\"" + long500 + "\"}",
                "{\"kind\":\"word\",\"term\":\"a\",\"meaning\":\"b\",\"tags\":[\"1\",\"2\",\"3\",\"4\",\"5\",\"6\","
                        + "\"7\",\"8\",\"9\"]}",
                "{\"kind\":\"word\",\"term\":\"a\",\"meaning\":\"b\",\"tags\":[\"x\",\"x\"]}",
                "{\"kind\":\"word\",\"term\":\"a\",\"meaning\":\"b\",\"tags\":[\"x\",\" x \"]}",
                "{\"kind\":\"word\",\"term\":\"a\",\"meaning\":\"b\",\"tags\":[\"  \"]}",
                "{\"kind\":\"word\",\"term\":\"a\",\"meaning\":\"b\",\"tags\":[\"" + "t".repeat(31) + "\"]}",
                "{\"kind\":\"word\",\"term\":\"a\",\"meaning\":\"b\",\"ease\":3}",
                "{\"kind\":\"word\",\"term\":\"a\",\"meaning\":\"b\",\"id\":\"" + UUID.randomUUID() + "\"}",
                "{\"kind\":\"word\",\"term\":\"a\\u0000b\",\"meaning\":\"b\"}",
                "{\"kind\":\"word\",\"term\":\"a\",\"meaning\":\"b\",\"tags\":\"x\"}",
                "not json",
                "[]"}) {
            create(me, CARDS, body).andExpect(status().isBadRequest());
        }
        assertThat(rows("english_cards", me)).isZero();
    }

    @Test
    void acceptsTheLimits() throws Exception {
        TestSession me = registerUser();

        create(me, CARDS, "{\"kind\":\"word\",\"term\":\"" + "a".repeat(200) + "\",\"meaning\":\"" + "b".repeat(500)
                        + "\",\"example\":\"" + "c".repeat(500) + "\",\"note\":\"" + "d".repeat(500)
                        + "\",\"tags\":[\"1\",\"2\",\"3\",\"4\",\"5\",\"6\",\"7\",\"" + "t".repeat(30) + "\"]}")
                .andExpect(status().isCreated());
    }

    @Test
    void stopsAtThreeThousandCards() throws Exception {
        TestSession me = registerUser();
        jdbc.update("""
                insert into english_cards (user_id, kind, term, meaning, due_on)
                select ?, 'word', 'term ' || g, 'm', current_date from generate_series(1, 3000) g""",
                UUID.fromString(me.userId()));

        create(me, CARDS, VALID).andExpect(status().isConflict());
        assertThat(rows("english_cards", me)).isEqualTo(3000);
        // Excluir um libera uma vaga.
        String first = JsonPath.read(
                read(me, CARDS).andReturn().getResponse().getContentAsString(), "$[0].id");
        remove(me, CARDS + "/" + first).andExpect(status().isNoContent());
        create(me, CARDS, VALID).andExpect(status().isCreated());
    }

    @Test
    void listsAllNewestFirstOrOnlyTheDueOnesMostOverdueFirst() throws Exception {
        TestSession me = registerUser();
        String overdue = card(me, "overdue");
        String yesterday = card(me, "yesterday");
        String later = card(me, "later");
        String dueToday = card(me, "today");
        setDue(overdue, today.minusDays(5));
        setDue(yesterday, today.minusDays(1));
        setDue(later, today.plusDays(3));

        read(me, CARDS)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(4))
                .andExpect(jsonPath("$[0].id").value(dueToday))
                .andExpect(jsonPath("$[1].id").value(later))
                .andExpect(jsonPath("$[2].id").value(yesterday))
                .andExpect(jsonPath("$[3].id").value(overdue));
        read(me, CARDS + "?due=" + today)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(3))
                .andExpect(jsonPath("$[0].id").value(overdue))
                .andExpect(jsonPath("$[1].id").value(yesterday))
                .andExpect(jsonPath("$[2].id").value(dueToday));
        read(me, CARDS + "?due=" + today.minusDays(3))
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].id").value(overdue));
        read(me, CARDS + "?due=" + today.plusDays(3)).andExpect(jsonPath("$.length()").value(4));
    }

    @Test
    void theDueListHasAtMostTwoHundredCards() throws Exception {
        TestSession me = registerUser();
        jdbc.update("""
                insert into english_cards (user_id, kind, term, meaning, due_on)
                select ?, 'word', 'term ' || g, 'm', ?::date - g from generate_series(1, 205) g""",
                UUID.fromString(me.userId()), Date.valueOf(today));

        read(me, CARDS + "?due=" + today)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(200))
                .andExpect(jsonPath("$[0].term").value("term 205"))
                .andExpect(jsonPath("$[199].term").value("term 6"));
        read(me, CARDS).andExpect(jsonPath("$.length()").value(205));
    }

    @Test
    void refusesABadDueDate() throws Exception {
        TestSession me = registerUser();

        read(me, CARDS + "?due=amanha").andExpect(status().isBadRequest());
        read(me, CARDS + "?due=+999999999-01-01").andExpect(status().isBadRequest());
        read(me, CARDS + "?due=1900-01-01").andExpect(status().isBadRequest());
    }

    @Test
    void usersNeverSeeOrTouchEachOthersCards() throws Exception {
        TestSession me = registerUser();
        TestSession intruder = registerUser();
        String id = card(me, "mine");
        review(me, id, today, "good");

        read(intruder, CARDS).andExpect(jsonPath("$").isEmpty());
        read(intruder, CARDS + "?due=" + today.plusDays(30)).andExpect(jsonPath("$").isEmpty());
        replace(intruder, CARDS + "/" + id, VALID).andExpect(status().isNotFound());
        remove(intruder, CARDS + "/" + id).andExpect(status().isNotFound());
        create(intruder, CARDS + "/" + id + "/review", "{\"date\":\"" + today + "\",\"grade\":\"easy\"}")
                .andExpect(status().isNotFound());
        // Um id que não existe responde igual: não dá para descobrir ids alheios.
        create(intruder, CARDS + "/" + UUID.randomUUID() + "/review",
                        "{\"date\":\"" + today + "\",\"grade\":\"easy\"}")
                .andExpect(status().isNotFound());
        // A tentativa não contou revisão para ninguém nem mexeu no cartão.
        assertThat(rows("english_review_days", intruder)).isZero();
        read(me, CARDS).andExpect(jsonPath("$[0].reps").value(1)).andExpect(jsonPath("$[0].term").value("mine"));
        assertThat(jdbc.queryForObject(
                        "select reviews from english_review_days where user_id = ?",
                        Long.class,
                        UUID.fromString(me.userId())))
                .isEqualTo(1);
    }

    @Test
    void reviewSchedulesTheNextDayByTheContractAndCountsTheDay() throws Exception {
        TestSession me = registerUser();
        String id = card(me, "climb");

        create(me, CARDS + "/" + id + "/review", "{\"date\":\"" + today + "\",\"grade\":\"good\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(id))
                .andExpect(jsonPath("$.intervalDays").value(1))
                .andExpect(jsonPath("$.reps").value(1))
                .andExpect(jsonPath("$.ease").value(2.5))
                .andExpect(jsonPath("$.dueOn").value(today.plusDays(1).toString()))
                .andExpect(jsonPath("$.lastReviewedOn").value(today.toString()));
        // Revisando no dia seguinte (a data vem do pedido, não do relógio do servidor).
        create(me, CARDS + "/" + id + "/review", "{\"date\":\"" + today.plusDays(1) + "\",\"grade\":\"good\"}")
                .andExpect(jsonPath("$.intervalDays").value(3))
                .andExpect(jsonPath("$.dueOn").value(today.plusDays(4).toString()));
        create(me, CARDS + "/" + id + "/review", "{\"date\":\"" + today + "\",\"grade\":\"easy\"}")
                // reps 2: 3 x 2,50 x 1,3 = 9,75 -> 10; ease 2,65
                .andExpect(jsonPath("$.intervalDays").value(10))
                .andExpect(jsonPath("$.ease").value(2.65))
                .andExpect(jsonPath("$.reps").value(3))
                .andExpect(jsonPath("$.dueOn").value(today.plusDays(10).toString()));
        create(me, CARDS + "/" + id + "/review", "{\"date\":\"" + today + "\",\"grade\":\"again\"}")
                .andExpect(jsonPath("$.intervalDays").value(0))
                .andExpect(jsonPath("$.reps").value(0))
                .andExpect(jsonPath("$.lapses").value(1))
                .andExpect(jsonPath("$.ease").value(2.45))
                .andExpect(jsonPath("$.dueOn").value(today.toString()));
        create(me, CARDS + "/" + id + "/review", "{\"date\":\"" + today + "\",\"grade\":\"hard\"}")
                .andExpect(jsonPath("$.intervalDays").value(1))
                .andExpect(jsonPath("$.ease").value(2.3))
                .andExpect(jsonPath("$.reps").value(1));

        // 5 revisões: 4 em "hoje" e 1 em "amanhã".
        assertThat(reviewsOn(me, today)).isEqualTo(4);
        assertThat(reviewsOn(me, today.plusDays(1))).isEqualTo(1);
    }

    @Test
    void theReviewDateMustBeFromSevenDaysAgoToTomorrow() throws Exception {
        TestSession me = registerUser();
        String id = card(me, "window");

        for (int offset : new int[] {-7, -1, 0, 1}) {
            review(me, id, today.plusDays(offset), "good");
        }
        for (int offset : new int[] {-8, 2, -400, 400}) {
            create(me, CARDS + "/" + id + "/review",
                            "{\"date\":\"" + today.plusDays(offset) + "\",\"grade\":\"good\"}")
                    .andExpect(status().isBadRequest());
        }
        create(me, CARDS + "/" + id + "/review", "{\"date\":\"+999999999-01-01\",\"grade\":\"good\"}")
                .andExpect(status().isBadRequest());
        // As recusadas não contaram: só as 4 válidas.
        assertThat(jdbc.queryForObject(
                        "select coalesce(sum(reviews), 0) from english_review_days where user_id = ?",
                        Long.class,
                        UUID.fromString(me.userId())))
                .isEqualTo(4);
    }

    @Test
    void refusesInvalidReviews() throws Exception {
        TestSession me = registerUser();
        String id = card(me, "bad");
        String path = CARDS + "/" + id + "/review";

        for (String body : new String[] {
                "{\"grade\":\"good\"}",
                "{\"date\":\"" + today + "\"}",
                "{\"date\":\"" + today + "\",\"grade\":\"perfect\"}",
                "{\"date\":\"" + today + "\",\"grade\":\"GOOD\"}",
                "{\"date\":\"hoje\",\"grade\":\"good\"}",
                "{\"date\":\"" + today + "\",\"grade\":\"good\",\"ease\":3}",
                "{\"date\":\"" + today + "\",\"grade\":null}"}) {
            create(me, path, body).andExpect(status().isBadRequest());
        }
        assertThat(rows("english_review_days", me)).isZero();
        read(me, CARDS).andExpect(jsonPath("$[0].reps").value(0));
    }

    @Test
    void everyRouteNeedsALogin() throws Exception {
        String id = UUID.randomUUID().toString();

        mvc.perform(get(CARDS))
                .andExpect(status().isUnauthorized());
        mvc.perform(post(CARDS)
                        .contentType(MediaType.APPLICATION_JSON).content(VALID))
                .andExpect(status().isUnauthorized());
        mvc.perform(post(
                                CARDS + "/" + id + "/review")
                        .contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isUnauthorized());
        mvc.perform(get(PRACTICE))
                .andExpect(status().isUnauthorized());
        mvc.perform(get(ENTRIES))
                .andExpect(status().isUnauthorized());
        mvc.perform(get(CLASSES))
                .andExpect(status().isUnauthorized());
        mvc.perform(get(SETTINGS))
                .andExpect(status().isUnauthorized());
        mvc.perform(get(SUMMARY))
                .andExpect(status().isUnauthorized());
    }

    private void setDue(String cardId, LocalDate date) {
        jdbc.update(
                "update english_cards set due_on = ? where id = ?", Date.valueOf(date), UUID.fromString(cardId));
    }

    private long reviewsOn(TestSession user, LocalDate day) {
        return jdbc.queryForObject(
                "select reviews from english_review_days where user_id = ? and day = ?",
                Long.class,
                UUID.fromString(user.userId()),
                Date.valueOf(day));
    }
}
