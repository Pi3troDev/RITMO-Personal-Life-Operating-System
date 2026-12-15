package br.com.pietroalves.dev.ritmo.devspace.service;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import br.com.pietroalves.dev.ritmo.common.ConflictException;
import br.com.pietroalves.dev.ritmo.devspace.repository.BugEntryRepository;
import br.com.pietroalves.dev.ritmo.devspace.repository.DevBoardRepository;
import br.com.pietroalves.dev.ritmo.devspace.repository.DevSkillRepository;
import br.com.pietroalves.dev.ritmo.devspace.repository.JobApplicationRepository;
import br.com.pietroalves.dev.ritmo.devspace.repository.ProjectIdeaRepository;
import br.com.pietroalves.dev.ritmo.project.repository.ProjectRepository;
import br.com.pietroalves.dev.ritmo.support.TestFixtures;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.json.JsonMapper;

/** Cada conta tem um teto por tipo de registro: no teto, nada é gravado. */
class DevSpaceLimitsTest {

    private final UUID user = UUID.randomUUID();

    @Test
    void skills() {
        DevSkillRepository repository = mock(DevSkillRepository.class);
        when(repository.countByUserId(user)).thenReturn(300L);
        DevSkillService service = new DevSkillService(repository, TestFixtures.clockAt(TestFixtures.NOW));

        assertThatThrownBy(() -> service.create(user, null)).isInstanceOf(ConflictException.class);
        verify(repository, never()).saveAndFlush(any());
    }

    @Test
    void bugs() {
        BugEntryRepository repository = mock(BugEntryRepository.class);
        when(repository.countByUserId(user)).thenReturn(500L);
        BugEntryService service = new BugEntryService(repository, mock(ProjectRepository.class));

        assertThatThrownBy(() -> service.create(user, null)).isInstanceOf(ConflictException.class);
        verify(repository, never()).saveAndFlush(any());
    }

    @Test
    void ideas() {
        ProjectIdeaRepository repository = mock(ProjectIdeaRepository.class);
        when(repository.countByUserId(user)).thenReturn(200L);
        ProjectIdeaService service = new ProjectIdeaService(repository, mock(ProjectRepository.class));

        assertThatThrownBy(() -> service.create(user, null)).isInstanceOf(ConflictException.class);
        verify(repository, never()).saveAndFlush(any());
    }

    @Test
    void jobs() {
        JobApplicationRepository repository = mock(JobApplicationRepository.class);
        when(repository.countByUserId(user)).thenReturn(300L);
        JobApplicationService service = new JobApplicationService(repository);

        assertThatThrownBy(() -> service.create(user, null)).isInstanceOf(ConflictException.class);
        verify(repository, never()).saveAndFlush(any());
    }

    @Test
    void boards() {
        DevBoardRepository repository = mock(DevBoardRepository.class);
        when(repository.countByUserId(user)).thenReturn(50L);
        DevBoardService service = new DevBoardService(repository, JsonMapper.builder().build());

        assertThatThrownBy(() -> service.create(user, null)).isInstanceOf(ConflictException.class);
        verify(repository, never()).saveAndFlush(any());
    }
}
