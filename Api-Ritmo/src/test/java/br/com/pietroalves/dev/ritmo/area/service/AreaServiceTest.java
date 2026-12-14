package br.com.pietroalves.dev.ritmo.area.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import br.com.pietroalves.dev.ritmo.area.dto.AreaRequest;
import br.com.pietroalves.dev.ritmo.area.dto.AreaResponse;
import br.com.pietroalves.dev.ritmo.area.model.Area;
import br.com.pietroalves.dev.ritmo.area.repository.AreaRepository;
import br.com.pietroalves.dev.ritmo.common.ConflictException;
import br.com.pietroalves.dev.ritmo.common.ResourceNotFoundException;
import br.com.pietroalves.dev.ritmo.user.model.User;
import br.com.pietroalves.dev.ritmo.user.repository.UserRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class AreaServiceTest {

    @Mock
    AreaRepository areas;

    @Mock
    UserRepository users;

    @InjectMocks
    AreaService service;

    private final UUID userId = UUID.randomUUID();
    private final User owner = new User("a@b.com", "hash", "A");

    private Area area(String name, int position) {
        return new Area(owner, name, "blue", "star", position);
    }

    @Test
    void createsAtTheEndWhenNoPositionIsGiven() {
        when(areas.existsByUserIdAndName(userId, "Nova")).thenReturn(false);
        when(areas.maxPosition(userId)).thenReturn(4);
        when(users.getReferenceById(userId)).thenReturn(owner);
        when(areas.save(any(Area.class))).thenAnswer(inv -> inv.getArgument(0));

        AreaResponse created = service.create(userId, new AreaRequest(" Nova ", "blue", "star", null));

        assertThat(created.name()).isEqualTo("Nova");
        assertThat(created.position()).isEqualTo(5);
    }

    @Test
    void respectsAnExplicitPosition() {
        when(areas.existsByUserIdAndName(userId, "Nova")).thenReturn(false);
        when(users.getReferenceById(userId)).thenReturn(owner);
        when(areas.save(any(Area.class))).thenAnswer(inv -> inv.getArgument(0));

        assertThat(service.create(userId, new AreaRequest("Nova", "blue", "star", 0)).position()).isZero();
    }

    @Test
    void rejectsADuplicateNameOnCreate() {
        when(areas.existsByUserIdAndName(userId, "Nova")).thenReturn(true);

        assertThatThrownBy(() -> service.create(userId, new AreaRequest("Nova", "blue", "star", null)))
                .isInstanceOf(ConflictException.class);
        verify(areas, never()).save(any());
    }

    @Test
    void listsInOrder() {
        when(areas.findByUserIdAndArchivedAtIsNullOrderByPositionAsc(userId))
                .thenReturn(List.of(area("A", 0), area("B", 1)));

        assertThat(service.list(userId)).extracting(AreaResponse::name).containsExactly("A", "B");
    }

    @Test
    void updateAllowsKeepingTheSameName() {
        UUID id = UUID.randomUUID();
        when(areas.findByIdAndUserId(id, userId)).thenReturn(Optional.of(area("Trabalho", 0)));

        AreaResponse updated = service.update(userId, id, new AreaRequest("Trabalho", "red", "bolt", 3));

        assertThat(updated.color()).isEqualTo("red");
        assertThat(updated.position()).isEqualTo(3);
        verify(areas, never()).existsByUserIdAndName(any(), any());
    }

    @Test
    void updateRejectsRenamingToAnExistingName() {
        UUID id = UUID.randomUUID();
        when(areas.findByIdAndUserId(id, userId)).thenReturn(Optional.of(area("Trabalho", 0)));
        when(areas.existsByUserIdAndName(userId, "Estudos")).thenReturn(true);

        assertThatThrownBy(() -> service.update(userId, id, new AreaRequest("Estudos", "red", "bolt", null)))
                .isInstanceOf(ConflictException.class);
    }

    @Test
    void anAreaOfSomeoneElseIsNotFound() {
        UUID id = UUID.randomUUID();
        when(areas.findByIdAndUserId(id, userId)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.get(userId, id)).isInstanceOf(ResourceNotFoundException.class);
        assertThatThrownBy(() -> service.delete(userId, id)).isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void deletesAnOwnedArea() {
        UUID id = UUID.randomUUID();
        Area existing = area("Trabalho", 0);
        when(areas.findByIdAndUserId(id, userId)).thenReturn(Optional.of(existing));

        service.delete(userId, id);

        verify(areas).delete(existing);
    }
}
