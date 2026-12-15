package br.com.pietroalves.dev.ritmo.english.repository;

import br.com.pietroalves.dev.ritmo.english.model.ReviewDay;
import br.com.pietroalves.dev.ritmo.english.model.ReviewDayId;
import java.time.LocalDate;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

/** Acesso ao contador diário de revisões ({@code english_review_days}), sempre filtrado pelo dono. */
public interface ReviewDayRepository extends JpaRepository<ReviewDay, ReviewDayId> {

    /** Soma 1 ao dia, criando a linha se for a primeira. Uma instrução só: duas revisões juntas não se perdem. */
    @Modifying
    @Query(value = """
            insert into english_review_days (user_id, day, reviews) values (:userId, :day, 1)
            on conflict (user_id, day) do update set reviews = english_review_days.reviews + 1""",
            nativeQuery = true)
    void increment(UUID userId, LocalDate day);

    @Query("select r from ReviewDay r where r.id.userId = :userId and r.id.day between :from and :to")
    List<ReviewDay> between(UUID userId, LocalDate from, LocalDate to);

    /** Todos os dias com revisão até a data, para contar a sequência. */
    @Query("select r.id.day from ReviewDay r where r.id.userId = :userId and r.id.day <= :date")
    Set<LocalDate> reviewedDaysUntil(UUID userId, LocalDate date);
}
