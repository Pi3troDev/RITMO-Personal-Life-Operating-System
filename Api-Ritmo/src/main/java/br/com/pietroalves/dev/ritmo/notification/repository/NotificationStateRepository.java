package br.com.pietroalves.dev.ritmo.notification.repository;

import br.com.pietroalves.dev.ritmo.notification.model.NotificationState;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/** Avisos lidos e dispensados. Toda consulta é filtrada pelo dono. */
public interface NotificationStateRepository extends JpaRepository<NotificationState, NotificationState.Key> {

    List<NotificationState> findByUserId(UUID userId);

    @Modifying
    @Query("delete from NotificationState s where s.userId = :userId and s.markedAt < :before")
    void deleteOlderThan(@Param("userId") UUID userId, @Param("before") Instant before);
}
