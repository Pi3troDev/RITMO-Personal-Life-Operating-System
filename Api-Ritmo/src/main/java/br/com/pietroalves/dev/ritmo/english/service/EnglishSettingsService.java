package br.com.pietroalves.dev.ritmo.english.service;

import br.com.pietroalves.dev.ritmo.english.dto.SettingsRequest;
import br.com.pietroalves.dev.ritmo.english.dto.SettingsResponse;
import br.com.pietroalves.dev.ritmo.english.model.EnglishCalendar;
import br.com.pietroalves.dev.ritmo.english.model.EnglishSettings;
import br.com.pietroalves.dev.ritmo.english.repository.EnglishSettingsRepository;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** As configurações do Centro de Inglês: o padrão vale até o usuário salvar as suas. */
@Service
public class EnglishSettingsService {

    private final EnglishSettingsRepository settings;

    public EnglishSettingsService(EnglishSettingsRepository settings) {
        this.settings = settings;
    }

    @Transactional(readOnly = true)
    public SettingsResponse get(UUID userId) {
        return SettingsResponse.from(settings.findById(userId).orElseGet(() -> EnglishSettings.defaults(userId)));
    }

    /** Troca todas as configurações; a primeira gravação cria a linha. */
    @Transactional
    public SettingsResponse replace(UUID userId, SettingsRequest request) {
        if (request.targetDate() != null) {
            EnglishCalendar.requireReasonable(request.targetDate());
        }
        EnglishSettings current = settings.findById(userId).orElseGet(() -> new EnglishSettings(userId));
        current.change(request);
        return SettingsResponse.from(settings.saveAndFlush(current));
    }
}
