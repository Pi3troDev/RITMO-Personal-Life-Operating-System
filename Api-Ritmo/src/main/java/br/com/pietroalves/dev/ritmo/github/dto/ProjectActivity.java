package br.com.pietroalves.dev.ritmo.github.dto;

import br.com.pietroalves.dev.ritmo.github.client.GitHubApi.Commit;
import br.com.pietroalves.dev.ritmo.github.client.GitHubApi.Item;
import br.com.pietroalves.dev.ritmo.github.client.GitHubApi.RepoInfo;
import br.com.pietroalves.dev.ritmo.github.client.GitHubApi.Run;
import com.fasterxml.jackson.annotation.JsonValue;
import java.util.List;
import java.util.Locale;

/**
 * O que aparece do GitHub na página do projeto.
 *
 * <p>Cada lista é nula quando aquela parte não pôde ser lida (permissão que o app não tem, por exemplo) e
 * vazia quando não há nada.
 *
 * @param state      o que deu para fazer; os demais campos só vêm com {@link State#OK}
 * @param installUrl onde liberar o repositório para o app
 */
public record ProjectActivity(
        State state,
        String installUrl,
        RepoInfo repository,
        List<Commit> commits,
        List<Item> pullRequests,
        List<Item> issues,
        List<Run> runs) {

    public static ProjectActivity only(State state, String installUrl) {
        return new ProjectActivity(state, installUrl, null, null, null, null, null);
    }

    /** Situação da leitura. */
    public enum State {
        OK,
        NOT_CONFIGURED,
        NOT_CONNECTED,
        NO_REPOSITORY,
        NO_ACCESS,
        UNAVAILABLE;

        @JsonValue
        public String value() {
            return name().toLowerCase(Locale.ROOT);
        }
    }
}
