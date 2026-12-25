package br.com.pietroalves.dev.ritmo.review.repository;

import java.time.Instant;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

/**
 * Leitura dos outros módulos para a revisão. Só há SELECT, e todos filtram pelo dono com o parâmetro
 * {@code :user}. Os valores entram sempre como parâmetros, nunca colados no SQL.
 *
 * <p>Os dias vêm com as duas pontas incluídas; os instantes, do início (incluído) ao fim (excluído).
 */
@Repository
public class ReviewNumbersStore {

    private final JdbcClient jdbc;

    public ReviewNumbersStore(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    /** Tarefas concluídas, e as com prazo no período que não foram concluídas até o fim dele. */
    public record TaskCount(int completed, int unfinished) {}

    /** Sessões de estudo e a soma dos minutos. */
    public record StudyCount(int sessions, int minutes) {}

    /** Páginas, dias com leitura e livros terminados. */
    public record ReadingCount(int pages, int days, int booksFinished) {}

    /** Reservado é o saldo do que entrou e saiu de contas de reserva e investimento. */
    public record FinanceCount(int transactions, long incomeCents, long expenseCents, long reservedCents) {}

    /** As médias são nulas quando não há registro. */
    public record HealthCount(
            int workouts, int workoutMinutes, int waterDays, Integer averageWaterMl,
            int sleepNights, Integer averageSleepMinutes) {}

    /** Capítulos lidos e momentos de oração. */
    public record SpiritualCount(int chapters, int prayerDays, int prayers, int prayerMinutes) {}

    /** Dias previstos (bits, 0 = domingo) de um hábito a partir de uma data. */
    public record HabitRule(UUID habitId, LocalDate validFrom, int weekdays) {}

    /** O que foi registrado em um dia de um hábito. */
    public record HabitMark(UUID habitId, LocalDate day, String status) {}

    /** Um objetivo e o que foi registrado para ele no período. */
    public record GoalActivity(
            UUID goalId, String name, String status,
            int tasksDone, int milestonesDone, int habitDays, int studyMinutes) {}

    public TaskCount tasks(UUID user, LocalDate from, LocalDate to, Instant start, Instant end) {
        return jdbc.sql("""
                        SELECT
                          (SELECT count(*) FROM task_completions
                            WHERE user_id = :user AND completed_at >= :start AND completed_at < :end) AS completed,
                          (SELECT count(*) FROM tasks
                            WHERE user_id = :user AND due_date BETWEEN :from AND :to
                              AND (completed_at IS NULL OR completed_at >= :end)) AS unfinished
                        """)
                .param("user", user)
                .param("from", from)
                .param("to", to)
                .param("start", utc(start))
                .param("end", utc(end))
                .query(TaskCount.class)
                .single();
    }

    public StudyCount study(UUID user, LocalDate from, LocalDate to) {
        return between("""
                        SELECT count(*) AS sessions, COALESCE(sum(minutes), 0) AS minutes
                        FROM study_sessions WHERE user_id = :user AND day BETWEEN :from AND :to
                        """, user, from, to)
                .query(StudyCount.class)
                .single();
    }

    public ReadingCount reading(UUID user, LocalDate from, LocalDate to) {
        return between("""
                        SELECT COALESCE(sum(end_page - start_page), 0) AS pages,
                               count(DISTINCT read_on) AS days,
                               (SELECT count(*) FROM books WHERE user_id = :user AND status = 'finished'
                                  AND finished_on BETWEEN :from AND :to) AS books_finished
                        FROM reading_logs WHERE user_id = :user AND read_on BETWEEN :from AND :to
                        """, user, from, to)
                .query(ReadingCount.class)
                .single();
    }

    public FinanceCount finance(UUID user, LocalDate from, LocalDate to) {
        return between("""
                        SELECT count(*) AS transactions,
                          COALESCE(sum(t.amount_cents) FILTER (WHERE t.type = 'income'), 0) AS income_cents,
                          COALESCE(sum(t.amount_cents) FILTER (WHERE t.type = 'expense'), 0) AS expense_cents,
                          COALESCE(sum(
                            CASE WHEN destination.kind IN ('reserve', 'investment') THEN t.amount_cents ELSE 0 END
                            - CASE WHEN source.kind IN ('reserve', 'investment') THEN t.amount_cents ELSE 0 END
                          ) FILTER (WHERE t.type = 'transfer'), 0) AS reserved_cents
                        FROM finance_transactions t
                        JOIN finance_accounts source ON source.id = t.account_id
                        LEFT JOIN finance_accounts destination ON destination.id = t.to_account_id
                        WHERE t.user_id = :user AND t.occurred_on BETWEEN :from AND :to
                        """, user, from, to)
                .query(FinanceCount.class)
                .single();
    }

    public HealthCount health(UUID user, LocalDate from, LocalDate to) {
        // Deitar depois da hora de acordar quer dizer que a noite passou da meia-noite.
        return between("""
                        SELECT w.workouts, w.workout_minutes, d.water_days, d.average_water_ml,
                               s.sleep_nights, s.average_sleep_minutes
                        FROM
                          (SELECT count(*) AS workouts, COALESCE(sum(duration_minutes), 0) AS workout_minutes
                             FROM workout_logs WHERE user_id = :user AND done_on BETWEEN :from AND :to) w,
                          (SELECT count(*) AS water_days, round(avg(total_ml))::int AS average_water_ml
                             FROM water_days
                             WHERE user_id = :user AND drank_on BETWEEN :from AND :to AND total_ml > 0) d,
                          (SELECT count(*) AS sleep_nights,
                                  round(avg((EXTRACT(EPOCH FROM (wake_time - bed_time)) / 60 + 1440)::int % 1440))::int
                                    AS average_sleep_minutes
                             FROM sleep_logs WHERE user_id = :user AND woke_on BETWEEN :from AND :to) s
                        """, user, from, to)
                .query(HealthCount.class)
                .single();
    }

    public SpiritualCount spiritual(UUID user, LocalDate from, LocalDate to) {
        return between("""
                        SELECT
                          (SELECT count(*) FROM bible_chapters
                             WHERE user_id = :user AND read_on BETWEEN :from AND :to) AS chapters,
                          count(DISTINCT prayed_on) AS prayer_days,
                          count(*) AS prayers,
                          COALESCE(sum(minutes), 0) AS prayer_minutes
                        FROM prayer_logs WHERE user_id = :user AND prayed_on BETWEEN :from AND :to
                        """, user, from, to)
                .query(SpiritualCount.class)
                .single();
    }

    public List<HabitRule> habitRules(UUID user) {
        return jdbc.sql("""
                        SELECT s.habit_id, s.valid_from, s.weekdays
                        FROM habit_schedules s JOIN habits h ON h.id = s.habit_id
                        WHERE h.user_id = :user
                        """)
                .param("user", user)
                .query(HabitRule.class)
                .list();
    }

    public List<HabitMark> habitMarks(UUID user, LocalDate from, LocalDate to) {
        return between("""
                        SELECT c.habit_id, c.day, c.status
                        FROM habit_checkins c JOIN habits h ON h.id = c.habit_id
                        WHERE h.user_id = :user AND c.day BETWEEN :from AND :to
                        """, user, from, to)
                .query(HabitMark.class)
                .list();
    }

    /** Os objetivos ativos ou concluídos, com o que se registrou para cada um no período. */
    public List<GoalActivity> goals(UUID user, LocalDate from, LocalDate to, Instant start, Instant end) {
        return between("""
                        SELECT g.id AS goal_id, g.name, g.status,
                          (SELECT count(*) FROM task_completions c JOIN tasks t ON t.id = c.task_id
                             WHERE t.goal_id = g.id AND c.user_id = :user
                               AND c.completed_at >= :start AND c.completed_at < :end) AS tasks_done,
                          (SELECT count(*) FROM goal_milestones m
                             WHERE m.goal_id = g.id AND m.done_at >= :start AND m.done_at < :end) AS milestones_done,
                          (SELECT count(*) FROM habit_checkins c JOIN habits h ON h.id = c.habit_id
                             WHERE h.goal_id = g.id AND h.user_id = :user AND c.status = 'done'
                               AND c.day BETWEEN :from AND :to) AS habit_days,
                          (SELECT COALESCE(sum(s.minutes), 0) FROM study_sessions s
                             JOIN study_tracks k ON k.id = s.track_id
                             WHERE k.goal_id = g.id AND s.user_id = :user
                               AND s.day BETWEEN :from AND :to) AS study_minutes
                        FROM goals g
                        WHERE g.user_id = :user AND g.status IN ('active', 'completed')
                        ORDER BY g.created_at, g.id
                        """, user, from, to)
                .param("start", utc(start))
                .param("end", utc(end))
                .query(GoalActivity.class)
                .list();
    }

    /** Em quantos dias cada humor foi anotado no Meu Dia. */
    public Map<String, Integer> moods(UUID user, LocalDate from, LocalDate to) {
        return between("""
                        SELECT mood, count(*) AS days FROM daily_reflections
                        WHERE user_id = :user AND day BETWEEN :from AND :to AND mood IS NOT NULL
                        GROUP BY mood
                        """, user, from, to)
                .query((row, index) -> Map.entry(row.getString("mood"), row.getInt("days")))
                .list()
                .stream()
                .collect(Collectors.toMap(Map.Entry::getKey, Map.Entry::getValue));
    }

    private JdbcClient.StatementSpec between(String sql, UUID user, LocalDate from, LocalDate to) {
        return jdbc.sql(sql).param("user", user).param("from", from).param("to", to);
    }

    private static OffsetDateTime utc(Instant instant) {
        return instant.atOffset(ZoneOffset.UTC);
    }
}
