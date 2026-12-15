package br.com.pietroalves.dev.ritmo.study.repository;

import br.com.pietroalves.dev.ritmo.study.model.StudyTrack;
import br.com.pietroalves.dev.ritmo.study.model.TrackStatus;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

/** Acesso à tabela {@code study_tracks}, sempre filtrado pelo dono. */
public interface StudyTrackRepository extends JpaRepository<StudyTrack, UUID> {

    List<StudyTrack> findByUserIdOrderByCreatedAt(UUID userId);

    List<StudyTrack> findByUserIdAndStatus(UUID userId, TrackStatus status);

    Optional<StudyTrack> findByIdAndUserId(UUID id, UUID userId);

    boolean existsByIdAndUserId(UUID id, UUID userId);

    long countByUserId(UUID userId);
}
