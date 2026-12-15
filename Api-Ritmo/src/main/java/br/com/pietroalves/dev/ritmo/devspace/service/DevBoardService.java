package br.com.pietroalves.dev.ritmo.devspace.service;

import br.com.pietroalves.dev.ritmo.common.ConflictException;
import br.com.pietroalves.dev.ritmo.common.InvalidRequestException;
import br.com.pietroalves.dev.ritmo.common.ResourceNotFoundException;
import br.com.pietroalves.dev.ritmo.devspace.dto.BoardDocument;
import br.com.pietroalves.dev.ritmo.devspace.dto.BoardResponse;
import br.com.pietroalves.dev.ritmo.devspace.dto.BoardSummaryResponse;
import br.com.pietroalves.dev.ritmo.devspace.dto.CreateBoardRequest;
import br.com.pietroalves.dev.ritmo.devspace.dto.UpdateBoardRequest;
import br.com.pietroalves.dev.ritmo.devspace.model.DevBoard;
import br.com.pietroalves.dev.ritmo.devspace.repository.DevBoardRepository;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.UUID;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.json.JsonMapper;

/**
 * Os quadros, sempre filtrados pelo dono. O desenho é validado e regravado pelo servidor: no banco só
 * entram os campos conhecidos.
 */
@Service
public class DevBoardService {

    static final int MAX_PER_USER = 50;
    static final int MAX_DOCUMENT_BYTES = 500 * 1024;

    private final DevBoardRepository boards;
    private final JsonMapper json;

    public DevBoardService(DevBoardRepository boards, JsonMapper json) {
        this.boards = boards;
        this.json = json;
    }

    @Transactional(readOnly = true)
    public List<BoardSummaryResponse> list(UUID userId) {
        return boards.summariesOf(userId);
    }

    @Transactional(readOnly = true)
    public BoardResponse get(UUID userId, UUID boardId) {
        DevBoard board = require(userId, boardId);
        return BoardResponse.from(board, json.readValue(board.getDocument(), BoardDocument.class));
    }

    @Transactional
    public BoardResponse create(UUID userId, CreateBoardRequest request) {
        if (boards.countByUserId(userId) >= MAX_PER_USER) {
            throw new ConflictException("Limite de " + MAX_PER_USER + " quadros. Exclua um para criar outro.");
        }
        BoardDocument document = request.document() == null ? BoardDocument.empty() : request.document();
        String encoded = encode(document);
        DevBoard board = new DevBoard(userId);
        board.change(request.name(), encoded, document.nodes().size());
        return BoardResponse.from(boards.saveAndFlush(board), document);
    }

    /**
     * Grava o quadro inteiro, desde que ninguém tenha gravado depois de a tela o abrir. A conferência
     * cobre a tela desatualizada; o {@code @Version} da entidade cobre duas gravações ao mesmo tempo.
     */
    @Transactional
    public BoardResponse update(UUID userId, UUID boardId, UpdateBoardRequest request) {
        DevBoard board = require(userId, boardId);
        if (board.getVersion() != request.version()) {
            throw outdated();
        }
        BoardDocument document = request.document();
        String encoded = encode(document);
        board.change(request.name(), encoded, document.nodes().size());
        try {
            boards.flush(); // a resposta precisa levar a versão nova
        } catch (OptimisticLockingFailureException e) {
            throw outdated();
        }
        return BoardResponse.from(board, document);
    }

    @Transactional
    public void delete(UUID userId, UUID boardId) {
        boards.delete(require(userId, boardId));
    }

    /** Valida e transforma no texto que vai para o banco. */
    private String encode(BoardDocument document) {
        BoardDocumentValidator.requireValid(document);
        String encoded = json.writeValueAsString(document);
        if (encoded.getBytes(StandardCharsets.UTF_8).length > MAX_DOCUMENT_BYTES) {
            throw new InvalidRequestException("O quadro passou de 500 KB. Divida o desenho em mais quadros.");
        }
        return encoded;
    }

    private DevBoard require(UUID userId, UUID boardId) {
        return boards.findByIdAndUserId(boardId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Quadro não encontrado."));
    }

    private static ConflictException outdated() {
        return new ConflictException("Este quadro foi salvo em outra aba. Recarregue antes de salvar.");
    }
}
