package br.com.pietroalves.dev.ritmo.devspace.service;

import br.com.pietroalves.dev.ritmo.common.ConflictException;
import br.com.pietroalves.dev.ritmo.common.ResourceNotFoundException;
import br.com.pietroalves.dev.ritmo.devspace.dto.PortfolioSettings;
import br.com.pietroalves.dev.ritmo.devspace.dto.PublicPortfolio;
import br.com.pietroalves.dev.ritmo.devspace.model.Portfolio;
import br.com.pietroalves.dev.ritmo.devspace.model.SkillStatus;
import br.com.pietroalves.dev.ritmo.devspace.repository.DevSkillRepository;
import br.com.pietroalves.dev.ritmo.devspace.repository.PortfolioRepository;
import br.com.pietroalves.dev.ritmo.project.model.Project;
import br.com.pietroalves.dev.ritmo.project.repository.ProjectRepository;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Configuração do dono e a visão pública, que só mostra o que ele escolheu. */
@Service
public class PortfolioService {

    private final PortfolioRepository portfolios;
    private final ProjectRepository projects;
    private final DevSkillRepository skills;

    public PortfolioService(PortfolioRepository portfolios, ProjectRepository projects, DevSkillRepository skills) {
        this.portfolios = portfolios;
        this.projects = projects;
        this.skills = skills;
    }

    @Transactional(readOnly = true)
    public Optional<PortfolioSettings> settings(UUID userId) {
        return portfolios.findById(userId).map(PortfolioService::toSettings);
    }

    @Transactional
    public PortfolioSettings save(UUID userId, PortfolioSettings request) {
        if (portfolios.existsBySlugAndUserIdNot(request.slug(), userId)) {
            throw new ConflictException("Este endereço já está em uso. Escolha outro.");
        }
        // Só entram projetos do próprio usuário.
        boolean foreign = request.projectIds().stream()
                .anyMatch(id -> projects.findByIdAndUserId(id, userId).isEmpty());
        if (foreign) {
            throw new ResourceNotFoundException("Projeto não encontrado.");
        }
        Portfolio portfolio = portfolios.findById(userId).orElseGet(() -> new Portfolio(userId));
        portfolio.setSlug(request.slug());
        portfolio.setEnabled(request.enabled());
        portfolio.setDisplayName(request.displayName().strip());
        portfolio.setHeadline(request.headline().strip());
        portfolio.setBio(request.bio().strip());
        portfolio.setGithubUrl(request.githubUrl());
        portfolio.setLinkedinUrl(request.linkedinUrl());
        portfolio.setShowSkills(request.showSkills());
        portfolio.select(request.projectIds());
        return toSettings(portfolios.save(portfolio));
    }

    /** Desligado e inexistente respondem igual: 404. */
    @Transactional(readOnly = true)
    public PublicPortfolio publicView(String slug) {
        Portfolio p = portfolios.findBySlugAndEnabledTrue(slug)
                .orElseThrow(() -> new ResourceNotFoundException("Portfólio não encontrado."));
        List<PublicPortfolio.Skill> known = !p.isShowSkills()
                ? List.of()
                : skills.findByUserIdOrderByCreatedAtAscIdAsc(p.getUserId()).stream()
                        .filter(s -> s.getStatus() == SkillStatus.KNOWN)
                        .map(s -> new PublicPortfolio.Skill(s.getArea().name().toLowerCase(Locale.ROOT), s.getName()))
                        .toList();
        List<PublicPortfolio.Work> works = p.selectedProjects().stream()
                .map(id -> projects.findByIdAndUserId(id, p.getUserId()))
                .flatMap(Optional::stream)
                .map(PortfolioService::toWork)
                .toList();
        return new PublicPortfolio(
                p.getDisplayName(), p.getHeadline(), p.getBio(), p.getGithubUrl(), p.getLinkedinUrl(), known, works);
    }

    private static PublicPortfolio.Work toWork(Project project) {
        return new PublicPortfolio.Work(
                project.getName(), project.getDescription(), project.getSiteUrl(), project.getRepositoryUrl());
    }

    private static PortfolioSettings toSettings(Portfolio p) {
        return new PortfolioSettings(
                p.getSlug(), p.isEnabled(), p.getDisplayName(), p.getHeadline(), p.getBio(),
                p.getGithubUrl(), p.getLinkedinUrl(), p.isShowSkills(), p.selectedProjects());
    }
}
