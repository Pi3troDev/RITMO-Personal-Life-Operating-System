package br.com.pietroalves.dev.ritmo.study.repository;

import br.com.pietroalves.dev.ritmo.study.model.StudySession;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

/** Acesso à tabela {@code study_sessions}, sempre filtrado pelo dono. */
public interface StudySessionRepository extends JpaRepository<StudySession, UUID> {

    /** Minutos de uma trilha: no total e dentro de um período. */
    interface TrackMinutes {
        UUID getTrackId();

        long getTotal();

        long getPeriod();
    }

    /** Minutos somados de um dia. */
    interface DayMinutes {
        LocalDate getDay();

        long getMinutes();
    }

    Optional<StudySession> findByIdAndUserId(UUID id, UUID userId);

    long countByUserIdAndDay(UUID userId, LocalDate day);

    List<StudySession> findByUserIdAndDayBetweenOrderByDayDescCreatedAtDesc(UUID userId, LocalDate from, LocalDate to);

    @Query("""
            select s.trackId as trackId, sum(s.minutes) as total,
                   sum(case when s.day between :from and :to then s.minutes else 0 end) as period
            from StudySession s
            where s.userId = :userId and s.trackId is not null
            group by s.trackId""")
    List<TrackMinutes> minutesByTrack(UUID userId, LocalDate from, LocalDate to);

    @Query("""
            select s.day as day, sum(s.minutes) as minutes
            from StudySession s
            where s.userId = :userId and s.day between :from and :to
            group by s.day""")
    List<DayMinutes> minutesByDay(UUID userId, LocalDate from, LocalDate to);

    /** Todos os dias com estudo até a data, para contar a sequência. */
    @Query("select distinct s.day from StudySession s where s.userId = :userId and s.day <= :date")
    Set<LocalDate> studiedDaysUntil(UUID userId, LocalDate date);
}
