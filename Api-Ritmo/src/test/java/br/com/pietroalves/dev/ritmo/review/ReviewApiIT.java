package br.com.pietroalves.dev.ritmo.review;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import br.com.pietroalves.dev.ritmo.support.IntegrationTest;
import com.jayway.jsonpath.JsonPath;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

/**
 * As Revisões contra o banco de verdade. Os dados dos outros módulos entram direto no banco, para
 * terem datas fixas: a semana de 11 a 17 de março de 2024 e a anterior.
 */
class ReviewApiIT extends IntegrationTest {

    private static final String BASE = "/api/v1/reviews";
    private static final String WEEK = BASE + "/weekly?date=2024-03-13";

    @Autowired
    private JdbcTemplate jdbc;

    private ResultActions call(TestSession user, MockHttpServletRequestBuilder request) throws Exception {
        return mvc.perform(request.header(HttpHeaders.AUTHORIZATION, user.bearer()));
    }

    private ResultActions save(TestSession user, String path, String json) throws Exception {
        return call(user, put(BASE + path).contentType(MediaType.APPLICATION_JSON).content(json));
    }

    private static String reflection(String wentWell, String focus, boolean complete) {
        return "{\"wentWell\":\"" + wentWell + "\",\"nextFocus\":\"" + focus + "\",\"complete\":" + complete + "}";
    }

    private void sql(TestSession user, String statement) {
        jdbc.update(statement, UUID.fromString(user.userId()));
    }

    private void study(TestSession user, String day, int minutes) {
        jdbc.update(
                "INSERT INTO study_sessions (user_id, day, minutes, title) VALUES (?, ?::date, ?, 'Java')",
                UUID.fromString(user.userId()), day, minutes);
    }

    /** Um pouco de cada módulo na semana de 11/03/2024, e uma sessão de estudo na anterior. */
    private void fillTheWeek(TestSession user) {
        sql(user, "INSERT INTO task_completions (task_id, user_id, completed_at) "
                + "VALUES (gen_random_uuid(), ?, '2024-03-12T15:00:00Z')");
        // 01h de segunda em UTC ainda é domingo (10/03) em São Paulo: fica na semana anterior.
        sql(user, "INSERT INTO task_completions (task_id, user_id, completed_at) "
                + "VALUES (gen_random_uuid(), ?, '2024-03-11T01:00:00Z')");
        study(user, "2024-03-11", 50);
        study(user, "2024-03-04", 30);

        UUID id = UUID.fromString(user.userId());
        UUID goal = UUID.randomUUID();
        jdbc.update("INSERT INTO goals (id, user_id, name, category, color, icon, status, progress_mode) "
                + "VALUES (?, ?, 'Aprender Java', 'academic', 'sky', 'star', 'active', 'manual')", goal, id);
        jdbc.update("INSERT INTO goals (user_id, name, category, color, icon, status, progress_mode) "
                + "VALUES (?, 'Correr', 'health', 'sky', 'star', 'active', 'manual')", id);
        jdbc.update("INSERT INTO goal_milestones (goal_id, title, done_at, position) "
                + "VALUES (?, 'Curso', '2024-03-14T12:00:00Z', 0)", goal);

        UUID habit = UUID.randomUUID();
        jdbc.update("INSERT INTO habits (id, user_id, name, icon, color, weekdays, target_type, status) "
                + "VALUES (?, ?, 'Ler', 'book', 'sky', 127, 'check', 'active')", habit, id);
        jdbc.update(
                "INSERT INTO habit_schedules (habit_id, valid_from, weekdays) VALUES (?, '2024-01-01', 127)", habit);
        jdbc.update("INSERT INTO habit_checkins (habit_id, day, status) VALUES (?, '2024-03-11', 'done')", habit);

        UUID book = UUID.randomUUID();
        jdbc.update("INSERT INTO books (id, user_id, title, total_pages, status) "
                + "VALUES (?, ?, 'DDD', 300, 'reading')", book, id);
        jdbc.update("INSERT INTO reading_logs (user_id, book_id, read_on, start_page, end_page) "
                + "VALUES (?, ?, '2024-03-13', 10, 35)", id, book);

        UUID account = UUID.randomUUID();
        UUID reserve = UUID.randomUUID();
        jdbc.update("INSERT INTO finance_accounts (id, user_id, name, kind) VALUES (?, ?, 'Conta', 'checking')",
                account, id);
        jdbc.update("INSERT INTO finance_accounts (id, user_id, name, kind) VALUES (?, ?, 'Reserva', 'reserve')",
                reserve, id);
        String transaction = "INSERT INTO finance_transactions "
                + "(user_id, type, description, amount_cents, occurred_on, account_id, to_account_id) "
                + "VALUES (?, ?, 'x', ?, '2024-03-15', ?, ?)";
        jdbc.update(transaction, id, "income", 500000, account, null);
        jdbc.update(transaction, id, "expense", 12050, account, null);
        jdbc.update(transaction, id, "transfer", 30000, account, reserve);

        sql(user, "INSERT INTO workout_logs (user_id, done_on, type, title, duration_minutes) "
                + "VALUES (?, '2024-03-12', 'walk', 'Caminhada', 40)");
        sql(user, "INSERT INTO water_days (user_id, drank_on, total_ml) VALUES (?, '2024-03-12', 2000)");
        sql(user, "INSERT INTO sleep_logs (user_id, woke_on, bed_time, wake_time) "
                + "VALUES (?, '2024-03-12', '23:00', '06:30')");
        sql(user, "INSERT INTO bible_chapters (user_id, book, chapter, read_on) VALUES (?, 'JHN', 1, '2024-03-16')");
        sql(user, "INSERT INTO prayer_logs (user_id, prayed_on, minutes) VALUES (?, '2024-03-17', 15)");
        sql(user, "INSERT INTO daily_reflections "
                + "(user_id, day, accomplished, pending, learned, improve, mood, updated_at) "
                + "VALUES (?, '2024-03-13', '', '', '', '', 'good', now())");
    }

    @Test
    void anEmptyPeriodHasNoSectionAndNoReview() throws Exception {
        TestSession me = registerUser();

        call(me, get(WEEK))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.periodStart").value("2024-03-11"))
                .andExpect(jsonPath("$.periodEnd").value("2024-03-17"))
                .andExpect(jsonPath("$.review").isEmpty())
                .andExpect(jsonPath("$.snapshot.current.tasks").isEmpty())
                .andExpect(jsonPath("$.snapshot.current.habits").isEmpty())
                .andExpect(jsonPath("$.snapshot.current.study").isEmpty())
                .andExpect(jsonPath("$.snapshot.current.reading").isEmpty())
                .andExpect(jsonPath("$.snapshot.current.finance").isEmpty())
                .andExpect(jsonPath("$.snapshot.current.health").isEmpty())
                .andExpect(jsonPath("$.snapshot.current.spiritual").isEmpty())
                .andExpect(jsonPath("$.snapshot.current.goals").isEmpty())
                .andExpect(jsonPath("$.snapshot.current.moods").isEmpty());
    }

    @Test
    void theNumbersComeFromEveryModuleAndAreComparedWithThePreviousWeek() throws Exception {
        TestSession me = registerUser();
        fillTheWeek(me);

        call(me, get(WEEK))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.snapshot.current.tasks.completed").value(1))
                .andExpect(jsonPath("$.snapshot.previous.tasks.completed").value(1))
                .andExpect(jsonPath("$.snapshot.current.study.minutes").value(50))
                .andExpect(jsonPath("$.snapshot.previous.study.minutes").value(30))
                .andExpect(jsonPath("$.snapshot.current.habits.done").value(1))
                .andExpect(jsonPath("$.snapshot.current.habits.expected").value(7))
                .andExpect(jsonPath("$.snapshot.current.reading.pages").value(25))
                .andExpect(jsonPath("$.snapshot.current.finance.incomeCents").value(500000))
                .andExpect(jsonPath("$.snapshot.current.finance.expenseCents").value(12050))
                .andExpect(jsonPath("$.snapshot.current.finance.reservedCents").value(30000))
                .andExpect(jsonPath("$.snapshot.current.health.workouts").value(1))
                .andExpect(jsonPath("$.snapshot.current.health.averageWaterMl").value(2000))
                .andExpect(jsonPath("$.snapshot.current.health.averageSleepMinutes").value(450))
                .andExpect(jsonPath("$.snapshot.current.spiritual.chapters").value(1))
                .andExpect(jsonPath("$.snapshot.current.spiritual.prayerMinutes").value(15))
                .andExpect(jsonPath("$.snapshot.current.goals.moved[0].name").value("Aprender Java"))
                .andExpect(jsonPath("$.snapshot.current.goals.moved[0].milestonesDone").value(1))
                .andExpect(jsonPath("$.snapshot.current.goals.idle[0]").value("Correr"))
                .andExpect(jsonPath("$.snapshot.current.moods.good").value(1))
                .andExpect(jsonPath("$.snapshot.comparisonStart").value("2024-03-04"))
                .andExpect(jsonPath("$.snapshot.comparedToDate").value(false));

        call(me, get(BASE + "/monthly?date=2024-03-13"))
                .andExpect(jsonPath("$.periodStart").value("2024-03-01"))
                .andExpect(jsonPath("$.periodEnd").value("2024-03-31"))
                .andExpect(jsonPath("$.snapshot.current.study.minutes").value(80));
    }

    @Test
    void unfinishedTasksWithADueDateInThePeriodAreCounted() throws Exception {
        TestSession me = registerUser();
        mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post("/api/v1/tasks")
                        .header(HttpHeaders.AUTHORIZATION, me.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Relatório\",\"dueDate\":\"2024-03-12\"}"))
                .andExpect(status().isCreated());

        call(me, get(WEEK))
                .andExpect(jsonPath("$.snapshot.current.tasks.unfinished").value(1))
                .andExpect(jsonPath("$.snapshot.current.tasks.completed").value(0));
    }

    @Test
    void theWeekFollowsTheProfile() throws Exception {
        TestSession me = registerUser();
        sql(me, "UPDATE user_settings SET week_starts_on = 0 WHERE user_id = ?");

        call(me, get(WEEK))
                .andExpect(jsonPath("$.periodStart").value("2024-03-10"))
                .andExpect(jsonPath("$.periodEnd").value("2024-03-16"));
    }

    @Test
    void theCurrentPeriodUsesTheUsersDay() throws Exception {
        TestSession me = registerUser();
        LocalDate today = LocalDate.now(ZoneId.of("America/Sao_Paulo"));

        call(me, get(BASE + "/monthly"))
                .andExpect(jsonPath("$.today").value(today.toString()))
                .andExpect(jsonPath("$.periodStart").value(today.withDayOfMonth(1).toString()));
    }

    @Test
    void savesTheReflectionAndListsTheHistory() throws Exception {
        TestSession me = registerUser();

        save(me, "/weekly/2024-03-06", reflection("  Estudei  ", "Dormir cedo", false))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.review.periodStart").value("2024-03-04"))
                .andExpect(jsonPath("$.review.wentWell").value("Estudei"))
                .andExpect(jsonPath("$.review.improve").value(""))
                .andExpect(jsonPath("$.review.completedAt").isEmpty());
        save(me, "/weekly/2024-03-13", reflection("Li", "", false));
        // Salvar de novo o mesmo período edita, não duplica.
        save(me, "/weekly/2024-03-11", reflection("Li muito", "", false));

        call(me, get(BASE + "?type=weekly"))
                .andExpect(jsonPath("$.totalItems").value(2))
                .andExpect(jsonPath("$.items[0].periodStart").value("2024-03-11"))
                .andExpect(jsonPath("$.items[0].wentWell").value("Li muito"));
        call(me, get(BASE + "?type=monthly")).andExpect(jsonPath("$.totalItems").value(0));
        call(me, get(WEEK)).andExpect(jsonPath("$.previousFocus").value("Dormir cedo"));
    }

    @Test
    void completingFreezesTheNumbersAndReopeningRecalculates() throws Exception {
        TestSession me = registerUser();
        study(me, "2024-03-11", 50);

        save(me, "/weekly/2024-03-11", reflection("ok", "", true))
                .andExpect(jsonPath("$.review.completedAt").isNotEmpty());
        study(me, "2024-03-12", 10);

        call(me, get(WEEK)).andExpect(jsonPath("$.snapshot.current.study.minutes").value(50));
        save(me, "/weekly/2024-03-11", reflection("corrigido", "", true))
                .andExpect(jsonPath("$.snapshot.current.study.minutes").value(50))
                .andExpect(jsonPath("$.review.wentWell").value("corrigido"));
        save(me, "/weekly/2024-03-11", reflection("corrigido", "", false))
                .andExpect(jsonPath("$.review.completedAt").isEmpty())
                .andExpect(jsonPath("$.snapshot.current.study.minutes").value(60));
    }

    @Test
    void aSavedReviewIsStillFoundAfterTheFirstDayOfTheWeekChanges() throws Exception {
        TestSession me = registerUser();
        save(me, "/weekly/2024-03-11", reflection("Segunda", "", false));
        sql(me, "UPDATE user_settings SET week_starts_on = 0 WHERE user_id = ?");

        call(me, get(BASE + "/weekly?date=2024-03-11"))
                .andExpect(jsonPath("$.periodStart").value("2024-03-11"))
                .andExpect(jsonPath("$.review.wentWell").value("Segunda"));
    }

    @Test
    void nobodySeesOrChangesSomeoneElsesReview() throws Exception {
        TestSession owner = registerUser();
        TestSession other = registerUser();
        fillTheWeek(owner);
        String body = save(owner, "/weekly/2024-03-11", reflection("Segredo", "Foco secreto", true))
                .andReturn().getResponse().getContentAsString();
        String id = JsonPath.read(body, "$.review.id");

        call(other, get(WEEK))
                .andExpect(jsonPath("$.review").isEmpty())
                .andExpect(jsonPath("$.previousFocus").value(""))
                .andExpect(jsonPath("$.snapshot.current.finance").isEmpty())
                .andExpect(jsonPath("$.snapshot.current.health").isEmpty())
                .andExpect(jsonPath("$.snapshot.current.spiritual").isEmpty())
                .andExpect(jsonPath("$.snapshot.current.goals").isEmpty())
                .andExpect(jsonPath("$.snapshot.current.habits").isEmpty());
        call(other, get(BASE + "/weekly?date=2024-03-20"))
                .andExpect(jsonPath("$.previousFocus").value(""));
        call(other, get(BASE + "?type=weekly")).andExpect(jsonPath("$.totalItems").value(0));
        save(other, "/weekly/2024-03-11", reflection("Meu", "", false))
                .andExpect(jsonPath("$.review.id").value(org.hamcrest.Matchers.not(id)));
        call(other, delete(BASE + "/" + id)).andExpect(status().isNotFound());

        call(owner, get(WEEK)).andExpect(jsonPath("$.review.wentWell").value("Segredo"));
        call(owner, delete(BASE + "/" + id)).andExpect(status().isNoContent());
        call(owner, get(BASE + "?type=weekly")).andExpect(jsonPath("$.totalItems").value(0));
    }

    @Test
    void rejectsInvalidRequests() throws Exception {
        TestSession me = registerUser();
        String future = LocalDate.now().plusDays(20).toString();

        call(me, get(BASE + "/yearly")).andExpect(status().isBadRequest());
        call(me, get(BASE + "/weekly?date=" + future)).andExpect(status().isBadRequest());
        call(me, get(BASE + "/weekly?date=1999-12-31")).andExpect(status().isBadRequest());
        call(me, get(BASE + "/weekly?date=%2B999999999-12-31")).andExpect(status().isBadRequest());
        call(me, get(BASE + "?type=weekly&page=-1")).andExpect(status().isBadRequest());
        save(me, "/weekly/2024-03-11", reflection("a".repeat(4001), "", false))
                .andExpect(status().isBadRequest());
        save(me, "/weekly/2024-03-11", reflection("\\u0000", "", false)).andExpect(status().isBadRequest());
        save(me, "/weekly/" + future, reflection("x", "", false)).andExpect(status().isBadRequest());
    }

    @Test
    void everyRouteRequiresLogin() throws Exception {
        mvc.perform(get(BASE + "/weekly")).andExpect(status().isUnauthorized());
        mvc.perform(get(BASE + "?type=weekly")).andExpect(status().isUnauthorized());
        mvc.perform(put(BASE + "/weekly/2024-03-11").contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isUnauthorized());
        mvc.perform(delete(BASE + "/" + UUID.randomUUID())).andExpect(status().isUnauthorized());
    }

    @Test
    void deletingTheAccountDeletesTheReviews() throws Exception {
        TestSession me = registerUser();
        save(me, "/weekly/2024-03-11", reflection("x", "", false));

        sql(me, "DELETE FROM users WHERE id = ?");

        assertThat(jdbc.queryForObject(
                        "SELECT count(*) FROM reviews WHERE user_id = ?", Integer.class, UUID.fromString(me.userId())))
                .isZero();
    }
}
