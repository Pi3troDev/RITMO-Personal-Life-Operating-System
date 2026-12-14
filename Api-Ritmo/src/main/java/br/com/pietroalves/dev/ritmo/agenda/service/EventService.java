package br.com.pietroalves.dev.ritmo.agenda.service;

import br.com.pietroalves.dev.ritmo.agenda.dto.CreateEventRequest;
import br.com.pietroalves.dev.ritmo.agenda.dto.EventResponse;
import br.com.pietroalves.dev.ritmo.agenda.dto.UpdateEventRequest;
import br.com.pietroalves.dev.ritmo.agenda.model.Event;
import br.com.pietroalves.dev.ritmo.agenda.model.EventDetails;
import br.com.pietroalves.dev.ritmo.agenda.repository.EventRepository;
import br.com.pietroalves.dev.ritmo.area.repository.AreaRepository;
import br.com.pietroalves.dev.ritmo.common.ResourceNotFoundException;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Regras dos eventos. Toda operação é filtrada pelo dono: evento (ou área) de outra pessoa não existe. */
@Service
public class EventService {

    private final EventRepository events;
    private final AreaRepository areas;

    public EventService(EventRepository events, AreaRepository areas) {
        this.events = events;
        this.areas = areas;
    }

    @Transactional(readOnly = true)
    public EventResponse get(UUID userId, UUID eventId) {
        return EventResponse.from(require(userId, eventId));
    }

    @Transactional
    public EventResponse create(UUID userId, CreateEventRequest request) {
        EventDetails details = request.toDetails();
        requireOwnedArea(userId, details.areaId());
        // saveAndFlush: createdAt só é preenchido pelo Hibernate no flush.
        return EventResponse.from(events.saveAndFlush(new Event(userId, details)));
    }

    @Transactional
    public EventResponse update(UUID userId, UUID eventId, UpdateEventRequest request) {
        Event event = require(userId, eventId);
        EventDetails details = request.toDetails();
        requireOwnedArea(userId, details.areaId());
        event.apply(details, request.status() != null ? request.status() : event.getStatus());
        return EventResponse.from(event);
    }

    @Transactional
    public void delete(UUID userId, UUID eventId) {
        events.delete(require(userId, eventId));
    }

    private Event require(UUID userId, UUID eventId) {
        return events.findByIdAndUserId(eventId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Evento não encontrado."));
    }

    /** Uma área informada precisa existir e ser do usuário. */
    private void requireOwnedArea(UUID userId, UUID areaId) {
        if (areaId != null && areas.findByIdAndUserId(areaId, userId).isEmpty()) {
            throw new ResourceNotFoundException("Área não encontrada.");
        }
    }
}
