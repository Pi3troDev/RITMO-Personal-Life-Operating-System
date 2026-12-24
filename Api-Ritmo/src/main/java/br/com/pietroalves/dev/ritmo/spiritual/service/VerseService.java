package br.com.pietroalves.dev.ritmo.spiritual.service;

import br.com.pietroalves.dev.ritmo.common.ConflictException;
import br.com.pietroalves.dev.ritmo.common.ResourceNotFoundException;
import br.com.pietroalves.dev.ritmo.spiritual.dto.VerseResponse;
import br.com.pietroalves.dev.ritmo.spiritual.dto.VerseUpsertRequest;
import br.com.pietroalves.dev.ritmo.spiritual.model.SavedVerse;
import br.com.pietroalves.dev.ritmo.spiritual.repository.SavedVerseRepository;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Os versículos guardados. */
@Service
public class VerseService {

    static final int MAX_PER_USER = 1000;

    private final SavedVerseRepository verses;

    public VerseService(SavedVerseRepository verses) {
        this.verses = verses;
    }

    @Transactional(readOnly = true)
    public List<VerseResponse> list(UUID userId) {
        return verses.findByUserIdOrderByCreatedAtDescIdDesc(userId).stream()
                .map(VerseResponse::from)
                .toList();
    }

    @Transactional
    public VerseResponse create(UUID userId, VerseUpsertRequest request) {
        if (verses.countByUserId(userId) >= MAX_PER_USER) {
            throw new ConflictException("Limite de " + MAX_PER_USER + " versículos. Apague algum para continuar.");
        }
        SavedVerse verse = new SavedVerse(userId);
        apply(verse, request);
        return VerseResponse.from(verses.saveAndFlush(verse));
    }

    @Transactional
    public VerseResponse update(UUID userId, UUID id, VerseUpsertRequest request) {
        SavedVerse verse = require(userId, id);
        apply(verse, request);
        return VerseResponse.from(verse);
    }

    @Transactional
    public void delete(UUID userId, UUID id) {
        verses.delete(require(userId, id));
    }

    private static void apply(SavedVerse verse, VerseUpsertRequest request) {
        verse.change(request.reference().strip(), request.text().strip(), Texts.clean(request.note()));
    }

    private SavedVerse require(UUID userId, UUID id) {
        return verses.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Versículo não encontrado."));
    }
}
