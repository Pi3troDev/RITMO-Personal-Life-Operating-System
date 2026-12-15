package br.com.pietroalves.dev.ritmo.english.repository;

import br.com.pietroalves.dev.ritmo.english.model.EnglishCard;
import jakarta.persistence.LockModeType;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

/** Acesso à tabela {@code english_cards}, sempre filtrado pelo dono. */
public interface EnglishCardRepository extends JpaRepository<EnglishCard, UUID> {

    Optional<EnglishCard> findByIdAndUserId(UUID id, UUID userId);

    /** Trava a linha até o fim da transação: duas revisões ao mesmo tempo não se atropelam. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select c from EnglishCard c where c.id = :id and c.userId = :userId")
    Optional<EnglishCard> findForUpdate(UUID id, UUID userId);

    /** Todos, os mais novos primeiro. */
    List<EnglishCard> findByUserIdOrderByCreatedAtDescIdDesc(UUID userId);

    /** Os 200 a revisar até a data, os mais atrasados primeiro. */
    List<EnglishCard> findTop200ByUserIdAndDueOnLessThanEqualOrderByDueOnAscCreatedAtAscIdAsc(
            UUID userId, LocalDate date);

    long countByUserId(UUID userId);

    long countByUserIdAndReps(UUID userId, int reps);

    long countByUserIdAndIntervalDaysGreaterThanEqual(UUID userId, int intervalDays);

    long countByUserIdAndDueOnLessThanEqual(UUID userId, LocalDate date);

    /** Já existe um termo igual, sem diferenciar maiúsculas? */
    @Query("select count(c) > 0 from EnglishCard c where c.userId = :userId and lower(c.term) = lower(:term)")
    boolean termExists(UUID userId, String term);

    /** O mesmo, ignorando o próprio cartão (na edição). */
    @Query("""
            select count(c) > 0 from EnglishCard c
            where c.userId = :userId and lower(c.term) = lower(:term) and c.id <> :id""")
    boolean termExistsExcept(UUID userId, String term, UUID id);
}
