package br.com.pietroalves.dev.ritmo.user.service;

import br.com.pietroalves.dev.ritmo.user.model.UserSettings;
import br.com.pietroalves.dev.ritmo.user.repository.UserSettingsRepository;
import java.time.DateTimeException;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.UUID;
import org.springframework.stereotype.Service;

/** O fuso horário das preferências do usuário: é nele que "hoje" começa e termina. */
@Service
public class UserZone {

    private final UserSettingsRepository settings;

    public UserZone(UserSettingsRepository settings) {
        this.settings = settings;
    }

    /** O fuso escolhido; se estiver inválido ou ausente, UTC. */
    public ZoneId of(UUID userId) {
        try {
            return settings.findById(userId).map(UserSettings::getTimezone).map(ZoneId::of).orElse(ZoneOffset.UTC);
        } catch (DateTimeException invalidZone) {
            return ZoneOffset.UTC;
        }
    }
}
