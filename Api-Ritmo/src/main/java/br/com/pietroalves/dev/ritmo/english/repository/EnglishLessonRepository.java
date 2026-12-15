package br.com.pietroalves.dev.ritmo.english.repository;

import br.com.pietroalves.dev.ritmo.english.model.EnglishLesson;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

/** Acesso à tabela {@code english_lessons}, sempre filtrado pelo dono. */
public interface EnglishLessonRepository extends JpaRepository<EnglishLesson, UUID> {

    /** Minutos de aula somados de um dia. */
    interface DayMinutes {
        LocalDate getDay();

        long getMinutes();
    }

    Optional<EnglishLesson> findByIdAndUserId(UUID id, UUID userId);

    long countByUserId(UUID userId);

    boolean existsByUserIdAndEventRefAndDay(UUID userId, String eventRef, LocalDate day);

    boolean existsByUserIdAndEventRefAndDayAndIdNot(UUID userId, String eventRef, LocalDate day, UUID id);

    List<EnglishLesson> findByUserIdAndDayBetweenOrderByDayDescCreatedAtDescIdDesc(
            UUID userId, LocalDate from, LocalDate to);

    /** Sem período: as 100 mais recentes. */
    List<EnglishLesson> findTop100ByUserIdOrderByDayDescCreatedAtDescIdDesc(UUID userId);

    @Query("""
            select l.day as day, sum(l.minutes) as minutes
            from EnglishLesson l
            where l.userId = :userId and l.day between :from and :to
            group by l.day""")
    List<DayMinutes> minutesByDay(UUID userId, LocalDate from, LocalDate to);

    /** Todos os dias com aula até a data, para contar a sequência. */
    @Query("select distinct l.day from EnglishLesson l where l.userId = :userId and l.day <= :date")
    Set<LocalDate> lessonDaysUntil(UUID userId, LocalDate date);
}
