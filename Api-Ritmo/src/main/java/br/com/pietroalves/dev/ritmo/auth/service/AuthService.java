package br.com.pietroalves.dev.ritmo.auth.service;

import br.com.pietroalves.dev.ritmo.auth.dto.AuthResponse;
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
import java.time.Clock;
import java.util.Locale;
import java.util.UUID;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Regras de cadastro, login, renovação e encerramento de sessão. */
@Service
public class AuthService {

    private static final String BAD_CREDENTIALS = "E-mail ou senha inválidos.";
    private static final String INVALID_SESSION = "Sessão inválida ou expirada. Entre novamente.";

    private final UserRepository users;
    private final PasswordEncoder passwordEncoder;
    private final PasswordPolicy passwordPolicy;
    private final JwtService jwtService;
    private final RefreshTokenService refreshTokens;
    private final ApplicationEventPublisher events;
    private final Clock clock;

    /** Hash de uma senha qualquer: usado para gastar o mesmo tempo quando o e-mail não existe. */
    private final String dummyHash;

    public AuthService(
            UserRepository users,
            PasswordEncoder passwordEncoder,
            PasswordPolicy passwordPolicy,
            JwtService jwtService,
            RefreshTokenService refreshTokens,
            ApplicationEventPublisher events,
            Clock clock) {
        this.users = users;
        this.passwordEncoder = passwordEncoder;
        this.passwordPolicy = passwordPolicy;
        this.jwtService = jwtService;
        this.refreshTokens = refreshTokens;
        this.events = events;
        this.clock = clock;
        this.dummyHash = passwordEncoder.encode("senha-falsa-para-igualar-o-tempo");
    }

    /** Resposta pronta + o refresh token (que o controller coloca no cookie). */
    public record Session(AuthResponse response, String refreshToken) {}

    @Transactional
    public Session register(RegisterRequest request) {
        String email = normalize(request.email());
        passwordPolicy.validate(request.password(), email);
        if (users.existsByEmail(email)) {
            throw new ConflictException("Este e-mail já está cadastrado.");
        }
        User user = users.save(new User(email, passwordEncoder.encode(request.password()), request.name().strip()));
        events.publishEvent(new UserRegisteredEvent(user.getId()));
        return openSession(user);
    }

    @Transactional
    public Session login(LoginRequest request) {
        User user = users.findByEmail(normalize(request.email())).orElse(null);
        // Sempre fazemos uma comparação de hash, existindo o e-mail ou não: o tempo de resposta
        // não revela quais e-mails estão cadastrados.
        boolean passwordMatches =
                passwordEncoder.matches(request.password(), user == null ? dummyHash : user.getPasswordHash());
        if (user == null || !passwordMatches) {
            throw new AuthenticationFailedException(BAD_CREDENTIALS);
        }
        user.setLastLoginAt(clock.instant());
        return openSession(user);
    }

    /** Sem rollback na falha: a revogação por reuso de token precisa ser gravada mesmo com o erro 401. */
    @Transactional(noRollbackFor = AuthenticationFailedException.class)
    public Session refresh(String refreshToken) {
        if (refreshToken == null || refreshToken.isBlank()) {
            throw new AuthenticationFailedException(INVALID_SESSION);
        }
        RefreshTokenService.Rotation rotation = refreshTokens.rotate(refreshToken);
        User user = users.findById(rotation.userId())
                .orElseThrow(() -> new AuthenticationFailedException(INVALID_SESSION));
        return new Session(accessResponse(user), rotation.newToken());
    }

    public void logout(String refreshToken) {
        if (refreshToken != null && !refreshToken.isBlank()) {
            refreshTokens.revokeSession(refreshToken);
        }
    }

    public void logoutEverywhere(UUID userId) {
        refreshTokens.revokeAllSessions(userId);
    }

    /** Troca a senha e derruba todas as sessões abertas (quem roubou a senha antiga perde o acesso). */
    @Transactional
    public void changePassword(UUID userId, ChangePasswordRequest request) {
        User user = users.findById(userId).orElseThrow(() -> new AuthenticationFailedException(BAD_CREDENTIALS));
        if (!passwordEncoder.matches(request.currentPassword(), user.getPasswordHash())) {
            throw new InvalidRequestException("Senha atual incorreta.");
        }
        passwordPolicy.validate(request.newPassword(), user.getEmail());
        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        refreshTokens.revokeAllSessions(userId);
    }

    private Session openSession(User user) {
        return new Session(accessResponse(user), refreshTokens.startSession(user.getId()));
    }

    private AuthResponse accessResponse(User user) {
        JwtService.AccessToken token = jwtService.issue(user.getId());
        return new AuthResponse(
                token.value(),
                "Bearer",
                token.expiresInSeconds(),
                new AuthResponse.UserSummary(user.getId(), user.getEmail(), user.getName()));
    }

    private static String normalize(String email) {
        return email.strip().toLowerCase(Locale.ROOT);
    }
}
