package br.com.pietroalves.dev.ritmo.user.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import br.com.pietroalves.dev.ritmo.common.InvalidRequestException;
import br.com.pietroalves.dev.ritmo.common.ResourceNotFoundException;
import br.com.pietroalves.dev.ritmo.user.dto.UpdateProfileRequest;
import br.com.pietroalves.dev.ritmo.user.dto.UserProfileResponse;
import br.com.pietroalves.dev.ritmo.user.model.Theme;
import br.com.pietroalves.dev.ritmo.user.model.User;
import br.com.pietroalves.dev.ritmo.user.model.UserSettings;
import br.com.pietroalves.dev.ritmo.user.repository.UserRepository;
import br.com.pietroalves.dev.ritmo.user.repository.UserSettingsRepository;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

@ExtendWith(MockitoExtension.class)
class UserServiceTest {

    @Mock
    UserRepository users;

    @Mock
    UserSettingsRepository settings;

    private final PasswordEncoder encoder = new BCryptPasswordEncoder(4);
    private UserService service;
    private final UUID id = UUID.randomUUID();
    private User user;
    private UserSettings prefs;

    @BeforeEach
    void setUp() {
        service = new UserService(users, settings, encoder);
        user = new User("ana@example.com", encoder.encode("senha-correta-1"), "Ana");
        prefs = new UserSettings(user);
    }

    @Test
    void returnsTheProfileWithoutSecrets() {
        when(users.findById(id)).thenReturn(Optional.of(user));
        when(settings.findById(id)).thenReturn(Optional.of(prefs));

        UserProfileResponse profile = service.getProfile(id);

        assertThat(profile.email()).isEqualTo("ana@example.com");
        assertThat(profile.settings().theme()).isEqualTo(Theme.DARK);
        assertThat(profile.toString()).doesNotContain("$2");
    }

    @Test
    void updatesOnlyTheProvidedFields() {
        when(users.findById(id)).thenReturn(Optional.of(user));
        when(settings.findById(id)).thenReturn(Optional.of(prefs));

        UserProfileResponse updated = service.updateProfile(
                id, new UpdateProfileRequest(" Ana Maria ", "Europe/Lisbon", "pt-PT", 0, Theme.LIGHT, "EUR", 300));

        assertThat(updated.name()).isEqualTo("Ana Maria");
        assertThat(updated.settings().timezone()).isEqualTo("Europe/Lisbon");
        assertThat(updated.settings().locale()).isEqualTo("pt-PT");
        assertThat(updated.settings().weekStartsOn()).isZero();
        assertThat(updated.settings().theme()).isEqualTo(Theme.LIGHT);
        assertThat(updated.settings().currency()).isEqualTo("EUR");
        assertThat(updated.settings().dailyCapacityMinutes()).isEqualTo(300);

        UserProfileResponse untouched =
                service.updateProfile(id, new UpdateProfileRequest(null, null, null, null, null, null, null));
        assertThat(untouched.settings().timezone()).isEqualTo("Europe/Lisbon");
    }

    @Test
    void rejectsAnUnknownTimezone() {
        when(users.findById(id)).thenReturn(Optional.of(user));
        when(settings.findById(id)).thenReturn(Optional.of(prefs));

        assertThatThrownBy(() -> service.updateProfile(
                        id, new UpdateProfileRequest(null, "Marte/Olympus", null, null, null, null, null)))
                .isInstanceOf(InvalidRequestException.class);
    }

    @Test
    void missingUserIsNotFound() {
        when(users.findById(id)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.getProfile(id)).isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void missingSettingsAreNotFound() {
        when(users.findById(id)).thenReturn(Optional.of(user));
        when(settings.findById(id)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.getProfile(id)).isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void deleteRequiresTheRightPassword() {
        when(users.findById(id)).thenReturn(Optional.of(user));

        assertThatThrownBy(() -> service.deleteAccount(id, "errada-errada-1"))
                .isInstanceOf(InvalidRequestException.class);
        verify(users, never()).delete(user);

        service.deleteAccount(id, "senha-correta-1");
        verify(users).delete(user);
    }
}
