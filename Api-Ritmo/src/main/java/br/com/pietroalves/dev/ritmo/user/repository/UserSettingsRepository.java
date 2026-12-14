package br.com.pietroalves.dev.ritmo.user.repository;

import br.com.pietroalves.dev.ritmo.user.model.UserSettings;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

/** O id das preferências é o próprio id do usuário, então {@code findById(userId)} já resolve. */
public interface UserSettingsRepository extends JpaRepository<UserSettings, UUID> {
}
