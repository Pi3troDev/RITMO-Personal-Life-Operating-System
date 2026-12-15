package br.com.pietroalves.dev.ritmo.devspace.service;

import br.com.pietroalves.dev.ritmo.common.ConflictException;
import br.com.pietroalves.dev.ritmo.common.InvalidRequestException;
import br.com.pietroalves.dev.ritmo.common.ResourceNotFoundException;
import br.com.pietroalves.dev.ritmo.devspace.dto.BugRequest;
import br.com.pietroalves.dev.ritmo.devspace.dto.BugResponse;
import br.com.pietroalves.dev.ritmo.devspace.model.BugEntry;
import br.com.pietroalves.dev.ritmo.devspace.model.DevDates;
import br.com.pietroalves.dev.ritmo.devspace.repository.BugEntryRepository;
import br.com.pietroalves.dev.ritmo.project.repository.ProjectRepository;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** O diário de bugs, sempre filtrado pelo dono. */
@Service
public class BugEntryService {

    static final int MAX_PER_USER = 500;

    private final BugEntryRepository bugs;
    private final ProjectRepository projects;

    public BugEntryService(BugEntryRepository bugs, ProjectRepository projects) {
        this.bugs = bugs;
        this.projects = projects;
    }

    /** Os mais recentes primeiro; a busca é feita na tela. */
    @Transactional(readOnly = true)
    public List<BugResponse> list(UUID userId) {
        return bugs.findByUserIdOrderByCreatedAtDescIdDesc(userId).stream().map(BugResponse::from).toList();
    }

    @Transactional
    public BugResponse create(UUID userId, BugRequest request) {
        if (bugs.countByUserId(userId) >= MAX_PER_USER) {
            throw new ConflictException("Limite de " + MAX_PER_USER + " registros. Exclua um para criar outro.");
        }
        validate(userId, request);
        BugEntry bug = new BugEntry(userId);
        bug.change(request);
        return BugResponse.from(bugs.saveAndFlush(bug));
    }

    @Transactional
    public BugResponse update(UUID userId, UUID bugId, BugRequest request) {
        BugEntry bug = require(userId, bugId);
        validate(userId, request);
        bug.change(request);
        bugs.flush(); // para a resposta já levar a nova data de atualização
        return BugResponse.from(bug);
    }

    @Transactional
    public void delete(UUID userId, UUID bugId) {
        bugs.delete(require(userId, bugId));
    }

    private void validate(UUID userId, BugRequest request) {
        List<String> tags = request.tags();
        if (tags != null && tags.stream().map(String::strip).distinct().count() != tags.size()) {
            throw new InvalidRequestException("Não repita etiquetas.");
        }
        DevDates.requireReasonable(request.solvedOn());
        if (request.projectId() != null && !projects.existsByIdAndUserId(request.projectId(), userId)) {
            throw new ResourceNotFoundException("Projeto não encontrado.");
        }
    }

    private BugEntry require(UUID userId, UUID bugId) {
        return bugs.findByIdAndUserId(bugId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Registro não encontrado."));
    }
}
