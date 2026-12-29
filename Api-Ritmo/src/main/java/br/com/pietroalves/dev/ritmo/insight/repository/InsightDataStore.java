package br.com.pietroalves.dev.ritmo.insight.repository;

import br.com.pietroalves.dev.ritmo.insight.model.InsightData;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

/**
 * Leitura (nunca escrita) dos dados dos outros módulos. Toda consulta filtra pelo dono, com parâmetros
 * nomeados, e não traz títulos, descrições nem textos da pessoa.
 */
@Repository
public class InsightDataStore {

    private final JdbcClient jdbc;

    public InsightDataStore(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    /** Os dias previstos de um hábito a partir de uma data. */
    public record ScheduleRow(UUID habitId, LocalDate from, int weekdays) {}

    /** Uma marcação de hábito: feito ou folga. */
    public record CheckinRow(UUID habitId, LocalDate day, boolean done) {}

    /** O horário de um sono. */
    public record SleepRow(LocalDate wokeOn, LocalTime bedTime, LocalTime wakeTime) {}

    /** O humor de um dia. */
    public record MoodRow(LocalDate day, boolean good) {}

    /** Um compromisso (ou série) com horário. */
    public record EventRow(String area, Instant startsAt, Instant endsAt, String recurrence) {}

    /** Quando cada tarefa foi concluída. */
    public List<Instant> completions(UUID userId, Instant since) {
        return jdbc.sql("SELECT completed_at FROM task_completions WHERE user_id = :user AND completed_at >= :since")
                .param("user", userId)
                .param("since", since.atOffset(ZoneOffset.UTC))
                .query((row, n) -> instant(row, "completed_at"))
                .list();
    }

    /** As regras de dias de todos os hábitos. */
    public List<ScheduleRow> habitSchedules(UUID userId) {
        return jdbc.sql(
                        """
                        SELECT s.habit_id, s.valid_from, s.weekdays
                        FROM habit_schedules s JOIN habits h ON h.id = s.habit_id
                        WHERE h.user_id = :user""")
                .param("user", userId)
                .query((row, n) -> new ScheduleRow(
                        row.getObject("habit_id", UUID.class), date(row, "valid_from"), row.getInt("weekdays")))
                .list();
    }

    /** Os dias feitos ou de folga desde uma data. */
    public List<CheckinRow> habitCheckins(UUID userId, LocalDate since) {
        return jdbc.sql(
                        """
                        SELECT c.habit_id, c.day, c.status
                        FROM habit_checkins c JOIN habits h ON h.id = c.habit_id
                        WHERE h.user_id = :user AND c.day >= :since AND c.status IN ('done', 'skipped')""")
                .param("user", userId)
                .param("since", since)
                .query((row, n) -> new CheckinRow(
                        row.getObject("habit_id", UUID.class),
                        date(row, "day"),
                        "done".equals(row.getString("status"))))
                .list();
    }

    /** As noites registradas desde uma data. */
    public List<SleepRow> sleep(UUID userId, LocalDate since) {
        return jdbc.sql(
                        """
                        SELECT woke_on, bed_time, wake_time FROM sleep_logs
                        WHERE user_id = :user AND woke_on >= :since""")
                .param("user", userId)
                .param("since", since)
                .query((row, n) -> new SleepRow(
                        date(row, "woke_on"),
                        row.getObject("bed_time", LocalTime.class),
                        row.getObject("wake_time", LocalTime.class)))
                .list();
    }

    /** O humor registrado desde uma data (só a escala, nunca o texto da reflexão). */
    public List<MoodRow> moods(UUID userId, LocalDate since) {
        return jdbc.sql(
                        """
                        SELECT day, mood FROM daily_reflections
                        WHERE user_id = :user AND day >= :since AND mood IS NOT NULL""")
                .param("user", userId)
                .param("since", since)
                .query((row, n) -> new MoodRow(
                        date(row, "day"), List.of("great", "good").contains(row.getString("mood"))))
                .list();
    }

    /** Compromissos com horário, não cancelados: os do período e as séries que começaram antes. */
    public List<EventRow> events(UUID userId, Instant since, Instant until) {
        return jdbc.sql(
                        """
                        SELECT coalesce(a.name, 'Sem área') AS area, e.starts_at, e.ends_at, e.recurrence
                        FROM events e LEFT JOIN areas a ON a.id = e.area_id AND a.user_id = e.user_id
                        WHERE e.user_id = :user AND NOT e.all_day AND e.status <> 'cancelled'
                          AND e.starts_at < :until AND (e.recurrence IS NOT NULL OR e.starts_at >= :since)""")
                .param("user", userId)
                .param("since", since.atOffset(ZoneOffset.UTC))
                .param("until", until.atOffset(ZoneOffset.UTC))
                .query((row, n) -> new EventRow(
                        row.getString("area"),
                        instant(row, "starts_at"),
                        instant(row, "ends_at"),
                        row.getString("recurrence")))
                .list();
    }

    /** Despesas lançadas no período. */
    public List<InsightData.Expense> expenses(UUID userId, LocalDate since, LocalDate until) {
        return jdbc.sql(
                        """
                        SELECT t.occurred_on, coalesce(c.name, 'Sem categoria') AS category, t.amount_cents
                        FROM finance_transactions t
                        LEFT JOIN finance_categories c ON c.id = t.category_id AND c.user_id = t.user_id
                        WHERE t.user_id = :user AND t.type = 'expense'
                          AND t.occurred_on BETWEEN :since AND :until""")
                .param("user", userId)
                .param("since", since)
                .param("until", until)
                .query((row, n) -> new InsightData.Expense(
                        date(row, "occurred_on"), row.getString("category"), row.getLong("amount_cents")))
                .list();
    }

    /** Minutos de estudo por sessão desde uma data. */
    public List<InsightData.Amount> studies(UUID userId, LocalDate since) {
        return amounts(
                "SELECT day AS date, minutes AS amount FROM study_sessions WHERE user_id = :user AND day >= :since",
                userId,
                since);
    }

    /** Páginas lidas por livro e dia desde uma data. */
    public List<InsightData.Amount> reading(UUID userId, LocalDate since) {
        return amounts(
                """
                SELECT read_on AS date, end_page - start_page AS amount FROM reading_logs
                WHERE user_id = :user AND read_on >= :since""",
                userId,
                since);
    }

    private List<InsightData.Amount> amounts(String sql, UUID userId, LocalDate since) {
        return jdbc.sql(sql)
                .param("user", userId)
                .param("since", since)
                .query((row, n) -> new InsightData.Amount(date(row, "date"), row.getInt("amount")))
                .list();
    }

    private static LocalDate date(ResultSet row, String column) throws SQLException {
        return row.getObject(column, LocalDate.class);
    }

    private static Instant instant(ResultSet row, String column) throws SQLException {
        return row.getObject(column, OffsetDateTime.class).toInstant();
    }
}
