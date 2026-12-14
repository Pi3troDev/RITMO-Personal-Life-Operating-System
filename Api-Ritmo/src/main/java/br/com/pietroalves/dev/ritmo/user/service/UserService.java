package br.com.pietroalves.dev.ritmo.user.service;

import br.com.pietroalves.dev.ritmo.common.InvalidRequestException;
import br.com.pietroalves.dev.ritmo.common.ResourceNotFoundException;
import br.com.pietroalves.dev.ritmo.user.dto.UpdateProfileRequest;
import br.com.pietroalves.dev.ritmo.user.dto.UserProfileResponse;
import br.com.pietroalves.dev.ritmo.user.model.User;
import br.com.pietroalves.dev.ritmo.user.model.UserSettings;
import br.com.pietroalves.dev.ritmo.user.repository.UserRepository;
import br.com.pietroalves.dev.ritmo.user.repository.UserSettingsRepository;
import java.time.DateTimeException;
import java.time.ZoneId;
import java.util.UUID;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Regras do perfil e das preferências do usuário logado. */
@Service
public class UserService {

    private final UserRepository users;
    private final UserSettingsRepository settings;
    private final PasswordEncoder passwordEncoder;

    public UserService(UserRepository users, UserSettingsRepository settings, PasswordEncoder passwordEncoder) {
        this.users = users;
        this.settings = settings;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional(readOnly = true)
    public UserProfileResponse getProfile(UUID userId) {
        return UserProfileResponse.from(requireUser(userId), requireSettings(userId));
    }

    @Transactional
    public UserProfileResponse updateProfile(UUID userId, UpdateProfileRequest request) {
        User user = requireUser(userId);
        UserSettings prefs = requireSettings(userId);

        if (request.name() != null) {
            user.setName(request.name().strip());
        }
        if (request.timezone() != null) {
            prefs.setTimezone(validTimezone(request.timezone()));
        }
        if (request.locale() != null) {
            prefs.setLocale(request.locale());
        }
        if (request.weekStartsOn() != null) {
            prefs.setWeekStartsOn(request.weekStartsOn().shortValue());
        }
        if (request.theme() != null) {
            prefs.setTheme(request.theme());
        }
        if (request.currency() != null) {
            prefs.setCurrency(request.currency());
        }
        if (request.dailyCapacityMinutes() != null) {
            prefs.setDailyCapacityMinutes(request.dailyCapacityMinutes());
        }
        return UserProfileResponse.from(user, prefs);
    }

    /** Apaga a conta e, por cascata no banco, todos os dados dela. Exige a senha. */
    @Transactional
    public void deleteAccount(UUID userId, String password) {
        User user = requireUser(userId);
        if (!passwordEncoder.matches(password, user.getPasswordHash())) {
            throw new InvalidRequestException("Senha incorreta.");
        }
        users.delete(user);
    }

    private static String validTimezone(String timezone) {
        try {
            return ZoneId.of(timezone).getId();
        } catch (DateTimeException e) {
            throw new InvalidRequestException("Fuso horário inválido.");
        }
    }

    private User requireUser(UUID userId) {
        return users.findById(userId).orElseThrow(() -> new ResourceNotFoundException("Usuário não encontrado."));
    }

    private UserSettings requireSettings(UUID userId) {
        return settings.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Preferências não encontradas."));
    }
}
