package br.com.pietroalves.dev.ritmo.github.service;

import br.com.pietroalves.dev.ritmo.common.ResourceNotFoundException;
import br.com.pietroalves.dev.ritmo.github.client.GitHubApi;
import br.com.pietroalves.dev.ritmo.github.config.GitHubProperties;
import br.com.pietroalves.dev.ritmo.github.dto.ProjectActivity;
import br.com.pietroalves.dev.ritmo.github.dto.ProjectActivity.State;
import br.com.pietroalves.dev.ritmo.github.exception.GitHubApiException;
import br.com.pietroalves.dev.ritmo.github.exception.GitHubAuthorizationRevokedException;
import br.com.pietroalves.dev.ritmo.github.model.RepositoryRef;
import br.com.pietroalves.dev.ritmo.project.model.Project;
import br.com.pietroalves.dev.ritmo.project.repository.ProjectRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.function.Supplier;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

/** Lê, do GitHub, a atividade do repositório ligado a um projeto do usuário. */
@Service
public class GitHubActivityService {

    private static final Logger LOG = LoggerFactory.getLogger(GitHubActivityService.class);

    private final GitHubProperties properties;
    private final GitHubConnectionService connections;
    private final GitHubApi github;
    private final ProjectRepository projects;

    public GitHubActivityService(
            GitHubProperties properties,
            GitHubConnectionService connections,
            GitHubApi github,
            ProjectRepository projects) {
        this.properties = properties;
        this.connections = connections;
        this.github = github;
        this.projects = projects;
    }

    public ProjectActivity activity(UUID userId, UUID projectId) {
        Project project = projects.findByIdAndUserId(projectId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Projeto não encontrado."));
        if (!properties.configured()) {
            return ProjectActivity.only(State.NOT_CONFIGURED, null);
        }
        Optional<RepositoryRef> repository = RepositoryRef.parse(project.getRepositoryUrl());
        if (repository.isEmpty()) {
            return ProjectActivity.only(State.NO_REPOSITORY, properties.installUrl());
        }
        try {
            Optional<String> token = connections.accessTokenFor(userId);
            if (token.isEmpty()) {
                return ProjectActivity.only(State.NOT_CONNECTED, properties.installUrl());
            }
            return read(token.get(), repository.get());
        } catch (GitHubAuthorizationRevokedException revoked) {
            connections.forget(userId);
            return ProjectActivity.only(State.NOT_CONNECTED, properties.installUrl());
        } catch (GitHubApiException e) {
            boolean hidden = e.status() == 403 || e.status() == 404;
            LOG.info("Leitura do GitHub falhou (HTTP {}).", e.status());
            return ProjectActivity.only(hidden ? State.NO_ACCESS : State.UNAVAILABLE, properties.installUrl());
        }
    }

    /** O repositório primeiro (diz se há acesso); o resto em paralelo, cada parte podendo falhar sozinha. */
    private ProjectActivity read(String token, RepositoryRef ref) {
        String owner = ref.owner();
        String name = ref.name();
        GitHubApi.RepoInfo repository = github.repository(token, owner, name);
        try (ExecutorService executor = Executors.newVirtualThreadPerTaskExecutor()) {
            var commits = section(executor, () -> github.commits(token, owner, name));
            var pulls = section(executor, () -> github.openPullRequests(token, owner, name));
            var issues = section(executor, () -> github.openIssues(token, owner, name));
            var runs = section(executor, () -> github.latestRuns(token, owner, name));
            return new ProjectActivity(
                    State.OK,
                    properties.installUrl(),
                    repository,
                    commits.join(),
                    pulls.join(),
                    issues.join(),
                    runs.join());
        }
    }

    private static <T> CompletableFuture<List<T>> section(ExecutorService executor, Supplier<List<T>> request) {
        return CompletableFuture.supplyAsync(request, executor).exceptionally(failure -> {
            LOG.info("Parte da atividade do GitHub não pôde ser lida.");
            return null;
        });
    }
}
