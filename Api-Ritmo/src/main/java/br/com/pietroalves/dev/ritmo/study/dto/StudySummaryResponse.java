package br.com.pietroalves.dev.ritmo.study.dto;

import java.time.LocalDate;
import java.util.List;

/**
 * O painel de estudos de um dia.
 *
 * @param weeklyTargetMinutes soma das metas das trilhas ativas
 * @param streakDays          dias seguidos com estudo
 * @param days                os últimos 84 dias terminando em {@code date}, em ordem crescente
 * @param plannedTopics       de trilhas ativas: em estudo, ou planejados para até {@code date} (os
 *                            atrasados entram)
 */
public record StudySummaryResponse(
        LocalDate date,
        long minutesToday,
        long minutesThisWeek,
        long weeklyTargetMinutes,
        int streakDays,
        List<Day> days,
        List<StudySessionResponse> sessionsToday,
        List<TopicResponse> plannedTopics) {

    /** Quanto se estudou num dia. */
    public record Day(LocalDate date, long minutes) {}
}
