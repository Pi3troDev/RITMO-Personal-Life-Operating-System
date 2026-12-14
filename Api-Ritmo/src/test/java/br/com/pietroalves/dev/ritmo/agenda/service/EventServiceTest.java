package br.com.pietroalves.dev.ritmo.agenda.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import br.com.pietroalves.dev.ritmo.agenda.dto.CreateEventRequest;
import br.com.pietroalves.dev.ritmo.agenda.dto.EventResponse;
import br.com.pietroalves.dev.ritmo.agenda.dto.UpdateEventRequest;
import br.com.pietroalves.dev.ritmo.agenda.model.Event;
import br.com.pietroalves.dev.ritmo.agenda.model.EventDetails;
import br.com.pietroalves.dev.ritmo.agenda.model.EventStatus;
import br.com.pietroalves.dev.ritmo.agenda.repository.EventRepository;
import br.com.pietroalves.dev.ritmo.area.model.Area;
import br.com.pietroalves.dev.ritmo.area.repository.AreaRepository;
import br.com.pietroalves.dev.ritmo.common.InvalidRequestException;
import br.com.pietroalves.dev.ritmo.common.ResourceNotFoundException;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class EventServiceTest {

    private static final Instant START = Instant.parse("2026-12-11T09:00:00Z");

    @Mock
    EventRepository events;

    @Mock
    AreaRepository areas;

    @InjectMocks
    EventService service;

    private final UUID userId = UUID.randomUUID();

    private CreateEventRequest create(UUID areaId, Instant end) {
        return new CreateEventRequest(" Dentista ", null, areaId, START, end, null, null, null, 15);
    }

    private UpdateEventRequest update(EventStatus status) {
        return new UpdateEventRequest("Novo título", null, null, START, START.plusSeconds(3600), true, "Sala 2",
                "FREQ=DAILY", null, status);
    }

    @Test
    void createsAScheduledEventWithATrimmedTitle() {
        when(events.saveAndFlush(any(Event.class))).thenAnswer(inv -> inv.getArgument(0));

        EventResponse created = service.create(userId, create(null, START.plusSeconds(1800)));

        assertThat(created.title()).isEqualTo("Dentista");
        assertThat(created.status()).isEqualTo(EventStatus.SCHEDULED);
        assertThat(created.allDay()).isFalse();
        assertThat(created.reminderMinutes()).isEqualTo(15);
    }

    @Test
    void refusesAnAreaThatIsNotTheUsers() {
        UUID foreignArea = UUID.randomUUID();
        when(areas.findByIdAndUserId(foreignArea, userId)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.create(userId, create(foreignArea, START.plusSeconds(60))))
                .isInstanceOf(ResourceNotFoundException.class);
        verify(events, never()).saveAndFlush(any());
    }

    @Test
    void acceptsAnAreaOwnedByTheUser() {
        UUID areaId = UUID.randomUUID();
        when(areas.findByIdAndUserId(areaId, userId)).thenReturn(Optional.of(org.mockito.Mockito.mock(Area.class)));
        when(events.saveAndFlush(any(Event.class))).thenAnswer(inv -> inv.getArgument(0));

        assertThat(service.create(userId, create(areaId, START.plusSeconds(60))).areaId()).isEqualTo(areaId);
    }

    @Test
    void refusesAnEndBeforeTheStart() {
        assertThatThrownBy(() -> service.create(userId, create(null, START.minusSeconds(60))))
                .isInstanceOf(InvalidRequestException.class);
    }

    @Test
    void updateReplacesTheFieldsAndAppliesTheGivenStatus() {
        Event existing = new Event(userId, new EventDetails("Velho", null, null, START, START.plusSeconds(60), false,
                null, null, null));
        UUID id = UUID.randomUUID();
        when(events.findByIdAndUserId(id, userId)).thenReturn(Optional.of(existing));

        EventResponse updated = service.update(userId, id, update(EventStatus.DONE));

        assertThat(updated.title()).isEqualTo("Novo título");
        assertThat(updated.allDay()).isTrue();
        assertThat(updated.recurrence()).isEqualTo("FREQ=DAILY");
        assertThat(updated.status()).isEqualTo(EventStatus.DONE);
    }

    @Test
    void updateKeepsTheCurrentStatusWhenNoneIsGiven() {
        Event existing = new Event(userId, new EventDetails("Velho", null, null, START, START.plusSeconds(60), false,
                null, null, null));
        existing.apply(new EventDetails("Velho", null, null, START, START.plusSeconds(60), false, null, null, null),
                EventStatus.CANCELLED);
        UUID id = UUID.randomUUID();
        when(events.findByIdAndUserId(id, userId)).thenReturn(Optional.of(existing));

        assertThat(service.update(userId, id, update(null)).status()).isEqualTo(EventStatus.CANCELLED);
    }

    @Test
    void getUpdateAndDeleteTreatSomeoneElsesEventAsMissing() {
        UUID id = UUID.randomUUID();
        when(events.findByIdAndUserId(id, userId)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.get(userId, id)).isInstanceOf(ResourceNotFoundException.class);
        assertThatThrownBy(() -> service.update(userId, id, update(null)))
                .isInstanceOf(ResourceNotFoundException.class);
        assertThatThrownBy(() -> service.delete(userId, id)).isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void deleteRemovesTheEvent() {
        Event existing = new Event(userId, new EventDetails("X", null, null, START, START.plusSeconds(60), false,
                null, null, null));
        UUID id = UUID.randomUUID();
        when(events.findByIdAndUserId(id, userId)).thenReturn(Optional.of(existing));

        service.delete(userId, id);

        verify(events).delete(existing);
    }
}
