package br.com.pietroalves.dev.ritmo.review.repository;

import br.com.pietroalves.dev.ritmo.review.model.Review;
import br.com.pietroalves.dev.ritmo.review.model.ReviewType;
import java.time.LocalDate;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

/** Acesso às revisões. Toda consulta leva o dono. */
public interface ReviewRepository extends JpaRepository<Review, UUID> {

    Optional<Review> findByIdAndUserId(UUID id, UUID userId);

    Optional<Review> findByUserIdAndTypeAndPeriodStart(UUID userId, ReviewType type, LocalDate periodStart);

    /** A revisão mais recente que termina dentro do intervalo: é dela que vem o foco combinado. */
    Optional<Review> findFirstByUserIdAndTypeAndPeriodEndBetweenOrderByPeriodStartDesc(
            UUID userId, ReviewType type, LocalDate from, LocalDate to);

    Page<Review> findByUserIdAndTypeOrderByPeriodStartDesc(UUID userId, ReviewType type, Pageable pageable);
}
