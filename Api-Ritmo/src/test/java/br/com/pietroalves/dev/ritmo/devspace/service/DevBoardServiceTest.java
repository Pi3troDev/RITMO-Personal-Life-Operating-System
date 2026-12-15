package br.com.pietroalves.dev.ritmo.devspace.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import br.com.pietroalves.dev.ritmo.common.ConflictException;
import br.com.pietroalves.dev.ritmo.devspace.dto.BoardDocument;
import br.com.pietroalves.dev.ritmo.devspace.dto.UpdateBoardRequest;
import br.com.pietroalves.dev.ritmo.devspace.model.DevBoard;
import br.com.pietroalves.dev.ritmo.devspace.repository.DevBoardRepository;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.dao.OptimisticLockingFailureException;
import tools.jackson.databind.json.JsonMapper;

/** Duas gravações ao mesmo tempo passam pela conferência da versão: o banco barra a segunda. */
class DevBoardServiceTest {

    private final UUID user = UUID.randomUUID();
    private final UUID id = UUID.randomUUID();
    private final DevBoardRepository boards = mock(DevBoardRepository.class);
    private final DevBoardService service = new DevBoardService(boards, JsonMapper.builder().build());

    @Test
    void aSimultaneousSaveBecomesAConflict() {
        DevBoard board = new DevBoard(user);
        when(boards.findByIdAndUserId(id, user)).thenReturn(Optional.of(board));
        doThrow(new OptimisticLockingFailureException("outra gravação")).when(boards).flush();
        UpdateBoardRequest request = new UpdateBoardRequest("x", BoardDocument.empty(), 0L);

        assertThatThrownBy(() -> service.update(user, id, request))
                .isInstanceOf(ConflictException.class)
                .hasMessageContaining("outra aba");
        assertThat(board.getName()).isEqualTo("x");
    }
}
