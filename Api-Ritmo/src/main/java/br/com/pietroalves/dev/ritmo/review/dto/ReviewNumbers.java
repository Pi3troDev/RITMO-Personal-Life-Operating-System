package br.com.pietroalves.dev.ritmo.review.dto;

import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Os números de um período. São contagens para informar: não há nota, meta nem comparação com outra
 * pessoa. Uma parte é nula quando não há nada registrado naquele módulo, e a tela não a mostra.
 *
 * @param moods dias em que cada humor foi anotado no Meu Dia
 */
public record ReviewNumbers(
        Tasks tasks,
        Habits habits,
        Study study,
        Reading reading,
        Finance finance,
        Health health,
        Spiritual spiritual,
        Goals goals,
        Map<String, Integer> moods) {

    /** @param unfinished com prazo no período e não concluídas até o fim dele */
    public record Tasks(int completed, int unfinished) {}

    /**
     * @param done     dias marcados como feitos
     * @param expected dias previstos (folga não conta)
     * @param skipped  dias marcados como folga
     */
    public record Habits(int done, int expected, int skipped) {}

    /** Tempo estudado e quantas sessões. */
    public record Study(int minutes, int sessions) {}

    /** Páginas lidas, dias com leitura e livros terminados. */
    public record Reading(int pages, int days, int booksFinished) {}

    /** @param reservedCents o que foi para reserva e investimento, menos o que saiu de lá */
    public record Finance(long incomeCents, long expenseCents, long reservedCents) {}

    /** As médias consideram só os dias com registro e são nulas sem eles. */
    public record Health(
            int workouts, int workoutMinutes, int waterDays, Integer averageWaterMl,
            int sleepNights, Integer averageSleepMinutes) {}

    /** Capítulos da Bíblia e momentos de oração. */
    public record Spiritual(int chapters, int prayerDays, int prayers, int prayerMinutes) {}

    /** @param idle nomes dos objetivos ativos sem nenhum registro no período */
    public record Goals(List<Goal> moved, List<String> idle) {}

    /** O que foi registrado para um objetivo no período. */
    public record Goal(
            UUID goalId, String name, int tasksDone, int milestonesDone, int habitDays, int studyMinutes) {}
}
