package br.com.pietroalves.dev.ritmo.auth.service;

import static br.com.pietroalves.dev.ritmo.support.TestFixtures.NOW;
import static br.com.pietroalves.dev.ritmo.support.TestFixtures.clockAt;
import static br.com.pietroalves.dev.ritmo.support.TestFixtures.securityProperties;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import br.com.pietroalves.dev.ritmo.auth.dto.ChangePasswordRequest;
import br.com.pietroalves.dev.ritmo.auth.dto.LoginRequest;
import br.com.pietroalves.dev.ritmo.auth.dto.RegisterRequest;
import br.com.pietroalves.dev.ritmo.common.AuthenticationFailedException;
import br.com.pietroalves.dev.ritmo.common.ConflictException;
import br.com.pietroalves.dev.ritmo.common.InvalidRequestException;
import br.com.pietroalves.dev.ritmo.security.JwtService;
import br.com.pietroalves.dev.ritmo.user.event.UserRegisteredEvent;
import br.com.pietroalves.dev.ritmo.user.model.User;
import br.com.pietroalves.dev.ritmo.user.repository.UserRepository;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.util.ReflectionTestUtils;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    private static final String PASSWORD = "uma-senha-forte-123";

    @Mock
    UserRepository users;

    @Mock
    RefreshTokenService refreshTokens;

    @Mock
    ApplicationEventPublisher events;

    private final PasswordEncoder encoder = new BCryptPasswordEncoder(4);
    private AuthService service;

    @BeforeEach
    void setUp() {
        JwtService jwt = new JwtService(securityProperties(10), clockAt(NOW));
        service = new AuthService(users, encoder, new PasswordPolicy(), jwt, refreshTokens, events, clockAt(NOW));
    }

    private User savedUser(String email) {
        User user = new User(email, encoder.encode(PASSWORD), "Ana");
        ReflectionTestUtils.setField(user, "id", UUID.randomUUID());
        return user;
    }

    @Test
    void registerStoresOnlyAHashAndPublishesTheEvent() {
        when(users.existsByEmail("ana@example.com")).thenReturn(false);
        when(users.save(any(User.class))).thenAnswer(inv -> {
            User u = inv.getArgument(0);
            ReflectionTestUtils.setField(u, "id", UUID.randomUUID());
            return u;
        });
        when(refreshTokens.startSession(any())).thenReturn("refresh-token");

        AuthService.Session session = service.register(new RegisterRequest("  Ana ", " Ana@Example.com ", PASSWORD));

        ArgumentCaptor<User> saved = ArgumentCaptor.forClass(User.class);
        verify(users).save(saved.capture());
        assertThat(saved.getValue().getEmail()).isEqualTo("ana@example.com");
        assertThat(saved.getValue().getPasswordHash()).isNotEqualTo(PASSWORD).startsWith("$2");
        verify(events).publishEvent(any(UserRegisteredEvent.class));
        assertThat(session.refreshToken()).isEqualTo("refresh-token");
        assertThat(session.response().tokenType()).isEqualTo("Bearer");
    }

    @Test
    void registerRejectsAnExistingEmail() {
        when(users.existsByEmail("ana@example.com")).thenReturn(true);

        assertThatThrownBy(() -> service.register(new RegisterRequest("Ana", "ana@example.com", PASSWORD)))
                .isInstanceOf(ConflictException.class);
        verify(users, never()).save(any());
    }

    @Test
    void registerRejectsAWeakPasswordBeforeTouchingTheDatabase() {
        assertThatThrownBy(() -> service.register(new RegisterRequest("Ana", "ana@example.com", "123")))
                .isInstanceOf(InvalidRequestException.class);
        verify(users, never()).save(any());
    }

    @Test
    void loginSucceedsWithTheRightPassword() {
        User user = savedUser("ana@example.com");
        when(users.findByEmail("ana@example.com")).thenReturn(Optional.of(user));
        when(refreshTokens.startSession(user.getId())).thenReturn("refresh-token");

        AuthService.Session session = service.login(new LoginRequest("ANA@example.com", PASSWORD));

        assertThat(session.response().user().email()).isEqualTo("ana@example.com");
        assertThat(user.getLastLoginAt()).isEqualTo(NOW);
    }

    @Test
    void loginFailsTheSameWayForWrongPasswordAndUnknownEmail() {
        User user = savedUser("ana@example.com");
        when(users.findByEmail("ana@example.com")).thenReturn(Optional.of(user));
        when(users.findByEmail("ghost@example.com")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.login(new LoginRequest("ana@example.com", "errada-errada-9")))
                .isInstanceOf(AuthenticationFailedException.class)
                .hasMessage("E-mail ou senha inválidos.");
        assertThatThrownBy(() -> service.login(new LoginRequest("ghost@example.com", PASSWORD)))
                .isInstanceOf(AuthenticationFailedException.class)
                .hasMessage("E-mail ou senha inválidos.");
    }

    @Test
    void refreshWithoutATokenFails() {
        assertThatThrownBy(() -> service.refresh(null)).isInstanceOf(AuthenticationFailedException.class);
        assertThatThrownBy(() -> service.refresh("  ")).isInstanceOf(AuthenticationFailedException.class);
    }

    @Test
    void refreshIssuesANewAccessTokenAndRotatesTheRefreshToken() {
        User user = savedUser("ana@example.com");
        when(refreshTokens.rotate("old")).thenReturn(new RefreshTokenService.Rotation(user.getId(), "new"));
        when(users.findById(user.getId())).thenReturn(Optional.of(user));

        AuthService.Session session = service.refresh("old");

        assertThat(session.refreshToken()).isEqualTo("new");
        assertThat(session.response().accessToken()).isNotBlank();
    }

    @Test
    void logoutIgnoresMissingTokensAndRevokesPresentOnes() {
        service.logout(null);
        service.logout(" ");
        verify(refreshTokens, never()).revokeSession(any());

        service.logout("abc");
        verify(refreshTokens).revokeSession("abc");
    }

    @Test
    void logoutEverywhereRevokesAllSessions() {
        UUID id = UUID.randomUUID();

        service.logoutEverywhere(id);

        verify(refreshTokens).revokeAllSessions(id);
    }

    @Test
    void changePasswordChecksTheCurrentOneAndRevokesSessions() {
        User user = savedUser("ana@example.com");
        when(users.findById(user.getId())).thenReturn(Optional.of(user));

        service.changePassword(user.getId(), new ChangePasswordRequest(PASSWORD, "outra-senha-forte-456"));

        assertThat(encoder.matches("outra-senha-forte-456", user.getPasswordHash())).isTrue();
        verify(refreshTokens).revokeAllSessions(user.getId());
    }

    @Test
    void changePasswordRejectsAWrongCurrentPassword() {
        User user = savedUser("ana@example.com");
        when(users.findById(user.getId())).thenReturn(Optional.of(user));

        assertThatThrownBy(() -> service.changePassword(
                        user.getId(), new ChangePasswordRequest("errada-errada-1", "outra-senha-forte-456")))
                .isInstanceOf(InvalidRequestException.class);
        verify(refreshTokens, never()).revokeAllSessions(any());
    }
}
