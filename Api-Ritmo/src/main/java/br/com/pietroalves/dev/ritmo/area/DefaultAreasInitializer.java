package br.com.pietroalves.dev.ritmo.area;

import br.com.pietroalves.dev.ritmo.user.UserRegisteredEvent;
import br.com.pietroalves.dev.ritmo.user.UserRepository;
import java.util.List;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

/**
 * Ouvinte do {@link UserRegisteredEvent}: dá a quem acabou de se cadastrar um conjunto inicial de áreas.
 * É uma fábrica de dados padrão (padrão Factory): para mudar o conjunto, só esta classe muda.
 */
@Component
class DefaultAreasInitializer {

    private record Template(String name, String color, String icon) {}

    private static final List<Template> DEFAULTS = List.of(
            new Template("Trabalho", "blue", "briefcase"),
            new Template("Estudos", "violet", "book-open"),
            new Template("Saúde", "green", "heart-pulse"),
            new Template("Finanças", "amber", "wallet"),
            new Template("Pessoal", "rose", "user"));

    private final AreaRepository areas;
    private final UserRepository users;

    DefaultAreasInitializer(AreaRepository areas, UserRepository users) {
        this.areas = areas;
        this.users = users;
    }

    @EventListener
    void on(UserRegisteredEvent event) {
        var user = users.getReferenceById(event.userId());
        for (int i = 0; i < DEFAULTS.size(); i++) {
            Template t = DEFAULTS.get(i);
            areas.save(new Area(user, t.name(), t.color(), t.icon(), i));
        }
    }
}
