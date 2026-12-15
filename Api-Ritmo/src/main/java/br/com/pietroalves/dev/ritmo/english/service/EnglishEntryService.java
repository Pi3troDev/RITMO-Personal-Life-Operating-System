package br.com.pietroalves.dev.ritmo.english.service;

import br.com.pietroalves.dev.ritmo.common.ConflictException;
import br.com.pietroalves.dev.ritmo.common.ResourceNotFoundException;
import br.com.pietroalves.dev.ritmo.english.dto.EntryRequest;
import br.com.pietroalves.dev.ritmo.english.dto.EntryResponse;
import br.com.pietroalves.dev.ritmo.english.model.WritingEntry;
import br.com.pietroalves.dev.ritmo.english.repository.WritingEntryRepository;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** O diário de escrita, sempre filtrado pelo dono. */
@Service
public class EnglishEntryService {

    static final int MAX_PER_USER = 400;

    private final WritingEntryRepository entries;
    private final EnglishToday today;

    public EnglishEntryService(WritingEntryRepository entries, EnglishToday today) {
        this.entries = entries;
        this.today = today;
    }

    /** Os mais recentes primeiro (o limite por conta já mantém a lista curta). */
    @Transactional(readOnly = true)
    public List<EntryResponse> list(UUID userId) {
        return entries.findByUserIdOrderByDayDescCreatedAtDescIdDesc(userId).stream()
                .map(EntryResponse::from)
                .toList();
    }

    @Transactional
    public EntryResponse create(UUID userId, EntryRequest request) {
        if (entries.countByUserId(userId) >= MAX_PER_USER) {
            throw new ConflictException("Limite de " + MAX_PER_USER + " textos. Exclua um para criar outro.");
        }
        today.requireTodayOrBefore(userId, request.date());
        WritingEntry entry = new WritingEntry(userId);
        entry.change(request);
        return EntryResponse.from(entries.saveAndFlush(entry));
    }

    @Transactional
    public EntryResponse update(UUID userId, UUID entryId, EntryRequest request) {
        WritingEntry entry = require(userId, entryId);
        today.requireTodayOrBefore(userId, request.date());
        entry.change(request);
        entries.flush(); // para a resposta já levar a nova data de atualização
        return EntryResponse.from(entry);
    }

    @Transactional
    public void delete(UUID userId, UUID entryId) {
        entries.delete(require(userId, entryId));
    }

    private WritingEntry require(UUID userId, UUID entryId) {
        return entries.findByIdAndUserId(entryId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Texto não encontrado."));
    }
}
