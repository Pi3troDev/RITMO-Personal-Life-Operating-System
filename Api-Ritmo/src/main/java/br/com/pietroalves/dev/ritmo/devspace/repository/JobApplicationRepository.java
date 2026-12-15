package br.com.pietroalves.dev.ritmo.devspace.repository;

import br.com.pietroalves.dev.ritmo.devspace.model.JobApplication;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

/** Acesso à tabela {@code dev_jobs}, sempre filtrado pelo dono. */
public interface JobApplicationRepository extends JpaRepository<JobApplication, UUID> {

    List<JobApplication> findByUserIdOrderByCreatedAtDescIdDesc(UUID userId);

    Optional<JobApplication> findByIdAndUserId(UUID id, UUID userId);

    long countByUserId(UUID userId);
}
