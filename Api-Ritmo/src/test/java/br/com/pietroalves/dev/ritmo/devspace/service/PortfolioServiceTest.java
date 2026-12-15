package br.com.pietroalves.dev.ritmo.devspace.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import br.com.pietroalves.dev.ritmo.common.ConflictException;
import br.com.pietroalves.dev.ritmo.common.ResourceNotFoundException;
import br.com.pietroalves.dev.ritmo.devspace.dto.PortfolioSettings;
import br.com.pietroalves.dev.ritmo.devspace.model.Portfolio;
import br.com.pietroalves.dev.ritmo.devspace.repository.DevSkillRepository;
import br.com.pietroalves.dev.ritmo.devspace.repository.PortfolioRepository;
import br.com.pietroalves.dev.ritmo.project.repository.ProjectRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class PortfolioServiceTest {

    private final PortfolioRepository portfolios = mock(PortfolioRepository.class);
    private final ProjectRepository projects = mock(ProjectRepository.class);
    private final PortfolioService service =
            new PortfolioService(portfolios, projects, mock(DevSkillRepository.class));
    private final UUID user = UUID.randomUUID();

    private static PortfolioSettings settings(List<UUID> ids) {
        return new PortfolioSettings("lucas", true, "Lucas", "", "", "", "", false, ids);
    }

    @Test
    void recusaProjetoDeOutraPessoa() {
        UUID foreign = UUID.randomUUID();
        when(projects.findByIdAndUserId(foreign, user)).thenReturn(Optional.empty());
        assertThatThrownBy(() -> service.save(user, settings(List.of(foreign))))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void recusaEnderecoEmUso() {
        when(portfolios.existsBySlugAndUserIdNot("lucas", user)).thenReturn(true);
        assertThatThrownBy(() -> service.save(user, settings(List.of()))).isInstanceOf(ConflictException.class);
    }

    @Test
    void desligadoRespondeComoInexistente() {
        when(portfolios.findBySlugAndEnabledTrue("lucas")).thenReturn(Optional.empty());
        assertThatThrownBy(() -> service.publicView("lucas")).isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void publicoNaoMostraHabilidadesSemPermissao() {
        Portfolio portfolio = new Portfolio(user);
        portfolio.setDisplayName("Lucas");
        when(portfolios.findBySlugAndEnabledTrue("lucas")).thenReturn(Optional.of(portfolio));
        assertThat(service.publicView("lucas").skills()).isEmpty();
    }
}
