package br.com.pietroalves.dev.ritmo.insight;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import br.com.pietroalves.dev.ritmo.support.IntegrationTest;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.ResultActions;

/** Os Insights contra o banco de verdade: as consultas, o fuso e o isolamento entre usuários. */
class InsightApiIT extends IntegrationTest {

    private static final String BASE = "/api/v1/insights";

    @Autowired
    private JdbcTemplate jdbc;

    private ResultActions read(TestSession user) throws Exception {
        return mvc.perform(get(BASE).header(HttpHeaders.AUTHORIZATION, user.bearer()));
    }

    @Test
    void requiresLogin() throws Exception {
        mvc.perform(get(BASE)).andExpect(status().isUnauthorized());
    }

    @Test
    void aNewAccountOnlyHasWhatIsMissing() throws Exception {
        read(registerUser())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.patterns").isEmpty())
                .andExpect(jsonPath("$.pending.length()").value(7))
                .andExpect(jsonPath("$.pending[0].kind").value("weekday_tasks"))
                .andExpect(jsonPath("$.pending[0].have").value(0));
    }

    @Test
    void computesEveryPatternOnlyFromTheOwnersRecords() throws Exception {
        TestSession me = registerUser();
        TestSession other = registerUser();
        seed(UUID.fromString(me.userId()));

        read(me)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.pending").isEmpty())
                .andExpect(jsonPath("$.patterns.length()").value(7))
                .andExpect(jsonPath("$.patterns[0].sample")
                        .value("20 tarefas concluídas em 20 dias, nas últimas 12 semanas."))
                .andExpect(jsonPath("$.patterns[3].kind").value("area_time"))
                .andExpect(jsonPath("$.patterns[3].chart[0].label").value("Trabalho"))
                .andExpect(jsonPath("$.patterns[4].link").value("/financas"));

        // Outra pessoa não vê nada disso.
        read(other)
                .andExpect(jsonPath("$.patterns").isEmpty())
                .andExpect(jsonPath("$.pending[?(@.have > 0)]").isEmpty());
    }

    private void seed(UUID user) {
        LocalDate today = LocalDate.now(ZoneId.of("America/Sao_Paulo"));
        UUID area = id("SELECT id FROM areas WHERE user_id = ? AND name = 'Trabalho'", user);

        for (int i = 0; i < 20; i++) {
            jdbc.update(
                    """
                    INSERT INTO task_completions (task_id, user_id, completed_at)
                    VALUES (?, ?, now() - ? * interval '1 day')""",
                    UUID.randomUUID(),
                    user,
                    i);
        }

        UUID habit = id(
                """
                INSERT INTO habits (user_id, name, icon, color, weekdays, target_type, status)
                VALUES (?, 'Ler', 'book', 'jade', 127, 'check', 'active') RETURNING id""",
                user);
        jdbc.update("INSERT INTO habit_schedules VALUES (?, ?, 127)", habit, today.minusDays(80));
        jdbc.update("INSERT INTO habit_checkins VALUES (?, ?, 'done', NULL)", habit, today.minusDays(1));
        jdbc.update("INSERT INTO habit_checkins VALUES (?, ?, 'skipped', NULL)", habit, today.minusDays(2));

        for (int i = 0; i < 14; i++) {
            LocalDate day = today.minusDays(i);
            jdbc.update(
                    "INSERT INTO sleep_logs (user_id, woke_on, bed_time, wake_time) VALUES (?, ?, '23:00', '06:00')",
                    user,
                    day);
            jdbc.update(
                    """
                    INSERT INTO daily_reflections
                        (user_id, day, accomplished, pending, learned, improve, mood, updated_at)
                    VALUES (?, ?, '', '', '', '', ?, now())""",
                    user,
                    day,
                    i % 2 == 0 ? "good" : "hard");
        }

        // Uma série diária que começou há 20 dias e um compromisso único, sem área.
        jdbc.update(
                """
                INSERT INTO events (user_id, area_id, title, starts_at, ends_at, recurrence)
                VALUES (?, ?, 'Bloco', now() - interval '20 days 3 hours', now() - interval '20 days 1 hour',
                        'FREQ=DAILY')""",
                user,
                area);
        jdbc.update(
                """
                INSERT INTO events (user_id, title, starts_at, ends_at)
                VALUES (?, 'Avulso', now() - interval '2 hours', now() - interval '1 hour')""",
                user);

        UUID account = id(
                "INSERT INTO finance_accounts (user_id, name, kind) VALUES (?, 'Conta', 'checking') RETURNING id",
                user);
        for (LocalDate date : new LocalDate[] {today, today.withDayOfMonth(1).minusMonths(1)}) {
            for (int i = 0; i < 5; i++) {
                jdbc.update(
                        """
                        INSERT INTO finance_transactions
                            (user_id, type, description, amount_cents, occurred_on, account_id)
                        VALUES (?, 'expense', 'Compra', 100, ?, ?)""",
                        user,
                        date,
                        account);
            }
        }

        UUID book = id(
                """
                INSERT INTO books (user_id, title, total_pages, status)
                VALUES (?, 'Livro', 300, 'reading') RETURNING id""",
                user);
        for (int i : new int[] {0, 1, 2, 30, 31, 32}) {
            jdbc.update(
                    "INSERT INTO study_sessions (user_id, day, minutes, title) VALUES (?, ?, 30, 'Sessão')",
                    user,
                    today.minusDays(i));
            jdbc.update(
                    """
                    INSERT INTO reading_logs (user_id, book_id, read_on, start_page, end_page)
                    VALUES (?, ?, ?, 0, 10)""",
                    user,
                    book,
                    today.minusDays(i));
        }
    }

    private UUID id(String sql, Object... args) {
        return jdbc.queryForObject(sql, UUID.class, args);
    }
}
