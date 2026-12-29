package br.com.pietroalves.dev.ritmo.notification.service;

import br.com.pietroalves.dev.ritmo.notification.dto.PreferencesRequest;
import br.com.pietroalves.dev.ritmo.notification.dto.PreferencesResponse;
import br.com.pietroalves.dev.ritmo.notification.model.NotificationPreferences;
import br.com.pietroalves.dev.ritmo.notification.repository.NotificationPreferencesRepository;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** As preferências de aviso de cada pessoa. */
@Service
public class NotificationPreferenceService {

    private final NotificationPreferencesRepository preferences;

    public NotificationPreferenceService(NotificationPreferencesRepository preferences) {
        this.preferences = preferences;
    }

    @Transactional(readOnly = true)
    public PreferencesResponse get(UUID userId) {
        return PreferencesResponse.from(current(userId));
    }

    @Transactional
    public PreferencesResponse replace(UUID userId, PreferencesRequest request) {
        NotificationPreferences current = current(userId);
        current.change(
                request.tasks(),
                request.events(),
                request.english(),
                request.habits(),
                request.bills(),
                request.goals(),
                request.financeGoals(),
                request.dayStart());
        return PreferencesResponse.from(preferences.saveAndFlush(current));
    }

    /** As salvas ou, se nunca salvou, os padrões. */
    NotificationPreferences current(UUID userId) {
        return preferences.findById(userId).orElseGet(() -> new NotificationPreferences(userId));
    }
}
