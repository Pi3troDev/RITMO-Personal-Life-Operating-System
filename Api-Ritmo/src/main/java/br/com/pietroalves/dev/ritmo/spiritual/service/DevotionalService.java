package br.com.pietroalves.dev.ritmo.spiritual.service;

import br.com.pietroalves.dev.ritmo.common.InvalidRequestException;
import br.com.pietroalves.dev.ritmo.common.ResourceNotFoundException;
import br.com.pietroalves.dev.ritmo.spiritual.dto.DevotionalResponse;
import br.com.pietroalves.dev.ritmo.spiritual.dto.DevotionalUpsertRequest;
import br.com.pietroalves.dev.ritmo.spiritual.model.Devotional;
import br.com.pietroalves.dev.ritmo.spiritual.repository.DevotionalRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** O devocional do dia. A chave é (dono, dia): não há como alcançar o de outra pessoa. */
@Service
public class DevotionalService {

    private final DevotionalRepository devotionals;
    private final SpiritualDates dates;

    public DevotionalService(DevotionalRepository devotionals, SpiritualDates dates) {
        this.devotionals = devotionals;
        this.dates = dates;
    }

    @Transactional(readOnly = true)
    public List<DevotionalResponse> latest(UUID userId) {
        return devotionals.findTop100ByUserIdOrderByDayDesc(userId).stream()
                .map(DevotionalResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public DevotionalResponse get(UUID userId, LocalDate day) {
        return DevotionalResponse.from(require(userId, day));
    }

    /** Cria ou substitui o devocional do dia. */
    @Transactional
    public DevotionalResponse save(UUID userId, LocalDate day, DevotionalUpsertRequest request) {
        LocalDate valid = dates.pastOrToday(userId, day);
        String passage = Texts.clean(request.passage());
        String message = Texts.clean(request.message());
        String application = Texts.clean(request.application());
        if (passage.isEmpty() && message.isEmpty() && application.isEmpty()) {
            throw new InvalidRequestException("Escreva ao menos um dos campos.");
        }
        Devotional devotional = devotionals.findByUserIdAndDay(userId, valid)
                .orElseGet(() -> new Devotional(userId, valid));
        devotional.change(passage, message, application);
        return DevotionalResponse.from(devotionals.saveAndFlush(devotional));
    }

    @Transactional
    public void delete(UUID userId, LocalDate day) {
        devotionals.delete(require(userId, day));
    }

    private Devotional require(UUID userId, LocalDate day) {
        return devotionals.findByUserIdAndDay(userId, day)
                .orElseThrow(() -> new ResourceNotFoundException("Não há devocional neste dia."));
    }
}
