package br.com.pietroalves.dev.ritmo.english.repository;

import br.com.pietroalves.dev.ritmo.english.model.PracticeLog;
import br.com.pietroalves.dev.ritmo.english.model.PracticeSkill;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

/** Acesso à tabela {@code english_practice}, sempre filtrado pelo dono. */
public interface PracticeLogRepository extends JpaRepository<PracticeLog, UUID> {

    /** Minutos de uma habilidade num dia. */
    interface SkillMinutes {
        LocalDate getDay();

        PracticeSkill getSkill();

        long getMinutes();
    }

    Optional<PracticeLog> findByIdAndUserId(UUID id, UUID userId);

    long countByUserIdAndDay(UUID userId, LocalDate day);

    List<PracticeLog> findByUserIdAndDayBetweenOrderByDayDescCreatedAtDescIdDesc(
            UUID userId, LocalDate from, LocalDate to);

    @Query("""
            select p.day as day, p.skill as skill, sum(p.minutes) as minutes
            from PracticeLog p
            where p.userId = :userId and p.day between :from and :to
            group by p.day, p.skill""")
    List<SkillMinutes> minutesBySkill(UUID userId, LocalDate from, LocalDate to);

    /** Todos os dias com prática até a data, para contar a sequência. */
    @Query("select distinct p.day from PracticeLog p where p.userId = :userId and p.day <= :date")
    Set<LocalDate> practicedDaysUntil(UUID userId, LocalDate date);
}
