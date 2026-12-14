package br.com.pietroalves.dev.ritmo.user.service;

import br.com.pietroalves.dev.ritmo.user.event.UserRegisteredEvent;
import br.com.pietroalves.dev.ritmo.user.model.UserSettings;
import br.com.pietroalves.dev.ritmo.user.repository.UserRepository;
import br.com.pietroalves.dev.ritmo.user.repository.UserSettingsRepository;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

/** Cria as preferências padrão de quem acabou de se cadastrar. */
@Component
class UserSettingsInitializer {

    private final UserRepository users;
    private final UserSettingsRepository settings;

    UserSettingsInitializer(UserRepository users, UserSettingsRepository settings) {
        this.users = users;
        this.settings = settings;
    }

    /** Roda dentro da mesma transação do cadastro: se algo falhar, nada fica pela metade. */
    @EventListener
    void on(UserRegisteredEvent event) {
        settings.save(new UserSettings(users.getReferenceById(event.userId())));
    }
}
