package br.com.pietroalves.dev.ritmo.study.repository;

import br.com.pietroalves.dev.ritmo.study.model.StudyTopic;
import br.com.pietroalves.dev.ritmo.study.model.TopicStatus;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

/** Acesso à tabela {@code study_topics}, sempre filtrado pelo dono. */
public interface StudyTopicRepository extends JpaRepository<StudyTopic, UUID> {

    /** Quantos tópicos uma trilha tem e quantos foram concluídos. */
    interface Progress {
        UUID getTrackId();

        long getTotal();

        long getDone();
    }

    List<StudyTopic> findByUserIdOrderByCreatedAt(UUID userId);

    List<StudyTopic> findByUserIdAndTrackIdOrderByCreatedAt(UUID userId, UUID trackId);

    Optional<StudyTopic> findByIdAndUserId(UUID id, UUID userId);

    long countByTrackId(UUID trackId);

    @Query("""
            select t.trackId as trackId, count(t) as total,
                   sum(case when t.status = :done then 1 else 0 end) as done
            from StudyTopic t
            where t.userId = :userId
            group by t.trackId""")
    List<Progress> progressByTrack(UUID userId, TopicStatus done);

    /** Os não concluídos que já estão em estudo ou que estavam planejados para até a data. */
    @Query("""
            select t from StudyTopic t
            where t.userId = :userId and t.status <> :done and (t.status = :studying or t.plannedFor <= :date)
            order by t.plannedFor asc nulls last, t.createdAt""")
    List<StudyTopic> pending(UUID userId, LocalDate date, TopicStatus studying, TopicStatus done);
}
