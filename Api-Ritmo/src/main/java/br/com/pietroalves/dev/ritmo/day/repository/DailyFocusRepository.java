package br.com.pietroalves.dev.ritmo.day.repository;

import br.com.pietroalves.dev.ritmo.day.model.DailyFocus;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/** Acesso à tabela {@code daily_focus}. */
public interface DailyFocusRepository extends JpaRepository<DailyFocus, DailyFocus.Key> {

    List<DailyFocus> findByUserIdAndDayOrderByPosition(UUID userId, LocalDate day);

    /** Apaga de uma vez (antes dos novos INSERTs da mesma transação). */
    @Modifying
    @Query("delete from DailyFocus f where f.userId = :userId and f.day = :day")
    int clear(@Param("userId") UUID userId, @Param("day") LocalDate day);
}
