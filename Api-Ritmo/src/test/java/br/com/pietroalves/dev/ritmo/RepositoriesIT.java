package br.com.pietroalves.dev.ritmo;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import br.com.pietroalves.dev.ritmo.area.model.Area;
import br.com.pietroalves.dev.ritmo.area.repository.AreaRepository;
import br.com.pietroalves.dev.ritmo.support.PostgresContainerSupport;
import br.com.pietroalves.dev.ritmo.user.model.User;
import br.com.pietroalves.dev.ritmo.user.repository.UserRepository;
import org.assertj.core.util.Throwables;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.test.context.ActiveProfiles;

@DataJpaTest // sobe só a parte de banco; cada teste é desfeito no final (rollback)
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE) // usa o PostgreSQL do Testcontainers
@ActiveProfiles("test")
class RepositoriesIT extends PostgresContainerSupport {

    @Autowired
    UserRepository users;

    @Autowired
    AreaRepository areas;

    @Test
    void findsUserByEmailIgnoringCase() {
        users.save(new User("repo.test@example.com", "hash", "Repo Test"));

        assertThat(users.findByEmail("REPO.TEST@example.com")).isPresent();
        assertThat(users.existsByEmail("nobody@example.com")).isFalse();
    }

    @Test
    void theDatabaseErrorDoesNotRepeatTheRowValues() {
        users.saveAndFlush(new User("secret.test@example.com", "hash", "Ana"));

        assertThatThrownBy(() -> users.saveAndFlush(new User("secret.test@example.com", "hash", "Bia")))
                .isInstanceOf(DataIntegrityViolationException.class)
                .satisfies(error ->
                        assertThat(Throwables.getStackTrace(error)).doesNotContain("secret.test@example.com"));
    }

    @Test
    void listsOnlyTheAreasOfTheUserInOrder() {
        User ana = users.save(new User("ana.test@example.com", "hash", "Ana"));
        User bia = users.save(new User("bia.test@example.com", "hash", "Bia"));
        areas.save(new Area(ana, "Study", "blue", "book", 2));
        areas.save(new Area(ana, "Work", "green", "briefcase", 1));
        Area biaArea = areas.save(new Area(bia, "Health", "red", "heart", 0));

        assertThat(areas.findByUserIdAndArchivedAtIsNullOrderByPositionAsc(ana.getId()))
                .extracting(Area::getName)
                .containsExactly("Work", "Study");

        // Ana não consegue ler a área de Bia.
        assertThat(areas.findByIdAndUserId(biaArea.getId(), ana.getId())).isEmpty();
    }
}
