package br.com.pietroalves.dev.ritmo.user.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import br.com.pietroalves.dev.ritmo.user.model.UserSettings;
import br.com.pietroalves.dev.ritmo.user.repository.UserSettingsRepository;
import java.time.ZoneOffset;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class UserZoneTest {

    private final UserSettingsRepository settings = mock(UserSettingsRepository.class);
    private final UUID userId = UUID.randomUUID();

    @Test
    void fallsBackToUtcWhenThereIsNoUsableTimezone() {
        UserZone zones = new UserZone(settings);
        when(settings.findById(userId)).thenReturn(Optional.empty());
        assertThat(zones.of(userId)).isEqualTo(ZoneOffset.UTC);

        UserSettings broken = mock(UserSettings.class);
        when(broken.getTimezone()).thenReturn("Lugar/Nenhum");
        when(settings.findById(userId)).thenReturn(Optional.of(broken));
        assertThat(zones.of(userId)).isEqualTo(ZoneOffset.UTC);
    }
}
