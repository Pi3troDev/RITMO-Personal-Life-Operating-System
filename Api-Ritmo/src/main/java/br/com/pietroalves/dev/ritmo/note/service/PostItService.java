package br.com.pietroalves.dev.ritmo.note.service;

import br.com.pietroalves.dev.ritmo.common.ConflictException;
import br.com.pietroalves.dev.ritmo.common.ResourceNotFoundException;
import br.com.pietroalves.dev.ritmo.note.dto.PostItRequest;
import br.com.pietroalves.dev.ritmo.note.dto.PostItResponse;
import br.com.pietroalves.dev.ritmo.note.model.PostIt;
import br.com.pietroalves.dev.ritmo.note.repository.PostItRepository;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** O mural de post-its de cada usuário. */
@Service
public class PostItService {

    /** Um mural, não um arquivo: o limite também segura o uso abusivo. */
    public static final int MAX_PER_USER = 50;

    private final PostItRepository notes;

    public PostItService(PostItRepository notes) {
        this.notes = notes;
    }

    @Transactional(readOnly = true)
    public List<PostItResponse> list(UUID userId) {
        return notes.findByUserIdOrderByPinnedDescCreatedAtDesc(userId).stream()
                .map(PostItResponse::from)
                .toList();
    }

    @Transactional
    public PostItResponse create(UUID userId, PostItRequest request) {
        if (notes.countByUserId(userId) >= MAX_PER_USER) {
            throw new ConflictException("Limite de " + MAX_PER_USER + " post-its. Apague um para colar outro.");
        }
        PostIt note = new PostIt(userId, request.content().strip(), request.colorOrDefault(), request.isPinned());
        return PostItResponse.from(notes.save(note));
    }

    @Transactional
    public PostItResponse update(UUID userId, UUID noteId, PostItRequest request) {
        PostIt note = require(userId, noteId);
        note.change(request.content().strip(), request.colorOrDefault(), request.isPinned());
        return PostItResponse.from(note);
    }

    @Transactional
    public void delete(UUID userId, UUID noteId) {
        notes.delete(require(userId, noteId));
    }

    private PostIt require(UUID userId, UUID noteId) {
        return notes.findByIdAndUserId(noteId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Post-it não encontrado."));
    }
}
