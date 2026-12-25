package br.com.pietroalves.dev.ritmo.notification.repository;

import br.com.pietroalves.dev.ritmo.notification.model.NotificationPreferences;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

/** Preferências de aviso; a chave primária é o próprio usuário. */
public interface NotificationPreferencesRepository extends JpaRepository<NotificationPreferences, UUID> {}
