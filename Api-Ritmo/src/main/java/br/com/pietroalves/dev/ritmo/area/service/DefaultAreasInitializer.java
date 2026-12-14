package br.com.pietroalves.dev.ritmo.area.service;

import br.com.pietroalves.dev.ritmo.area.model.Area;
import br.com.pietroalves.dev.ritmo.area.repository.AreaRepository;
import br.com.pietroalves.dev.ritmo.user.event.UserRegisteredEvent;
import br.com.pietroalves.dev.ritmo.user.repository.UserRepository;
import java.util.List;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

/**
 * Ouvinte do {@link UserRegisteredEvent}: dá a quem acabou de se cadastrar o conjunto inicial de áreas
 * do produto. É uma fábrica de dados padrão (padrão Factory): para mudar o conjunto, só esta classe muda.
 *
 * <p>As cores são nomes de tokens do design system ({@code docs/DESIGN_SYSTEM.md}) e os ícones são
 * nomes do Lucide; quem os transforma em pixels é o front.
 */
@Component
class DefaultAreasInitializer {

    private record Template(String name, String color, String icon) {}

    private static final List<Template> DEFAULTS = List.of(
            new Template("Trabalho", "trabalho", "briefcase"),
            new Template("Estudos", "estudos", "graduation-cap"),
            new Template("Programação", "programacao", "code"),
            new Template("Inglês", "ingles", "languages"),
            new Template("Academia", "academia", "dumbbell"),
            new Template("Espiritualidade", "espiritualidade", "book-heart"),
            new Template("Leitura", "leitura", "book-open"),
            new Template("Pessoal", "pessoal", "user"),
            new Template("Outros", "outros", "shapes"));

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
