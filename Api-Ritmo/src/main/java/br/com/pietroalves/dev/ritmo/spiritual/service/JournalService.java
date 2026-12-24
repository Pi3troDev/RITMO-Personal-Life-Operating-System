package br.com.pietroalves.dev.ritmo.spiritual.service;

import br.com.pietroalves.dev.ritmo.common.ConflictException;
import br.com.pietroalves.dev.ritmo.common.ResourceNotFoundException;
import br.com.pietroalves.dev.ritmo.spiritual.dto.JournalRequest;
import br.com.pietroalves.dev.ritmo.spiritual.dto.JournalResponse;
import br.com.pietroalves.dev.ritmo.spiritual.model.GratitudeEntry;
import br.com.pietroalves.dev.ritmo.spiritual.repository.GratitudeEntryRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** As anotações de gratidão. */
@Service
public class JournalService {

    static final int MAX_PER_USER = 5000;

    private final GratitudeEntryRepository entries;
    private final SpiritualDates dates;

    public JournalService(GratitudeEntryRepository entries, SpiritualDates dates) {
        this.entries = entries;
        this.dates = dates;
    }

    @Transactional(readOnly = true)
    public List<JournalResponse> latest(UUID userId) {
        return entries.findTop200ByUserIdOrderByDayDescCreatedAtDesc(userId).stream()
                .map(JournalResponse::from)
                .toList();
    }

    @Transactional
    public JournalResponse create(UUID userId, JournalRequest request) {
        if (entries.countByUserId(userId) >= MAX_PER_USER) {
            throw new ConflictException("Limite de " + MAX_PER_USER + " anotações. Apague algumas para continuar.");
        }
        GratitudeEntry entry = new GratitudeEntry(userId);
        entry.change(dates.pastOrToday(userId, request.date()), request.text().strip());
        return JournalResponse.from(entries.saveAndFlush(entry));
    }

    @Transactional
    public JournalResponse update(UUID userId, UUID id, JournalRequest request) {
        GratitudeEntry entry = require(userId, id);
        LocalDate day = request.date() == null ? entry.getDay() : dates.pastOrToday(userId, request.date());
        entry.change(day, request.text().strip());
        return JournalResponse.from(entry);
    }

    @Transactional
    public void delete(UUID userId, UUID id) {
        entries.delete(require(userId, id));
    }

    private GratitudeEntry require(UUID userId, UUID id) {
        return entries.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Anotação não encontrada."));
    }
}
