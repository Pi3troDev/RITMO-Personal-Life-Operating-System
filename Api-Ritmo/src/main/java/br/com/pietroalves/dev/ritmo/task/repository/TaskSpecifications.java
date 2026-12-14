package br.com.pietroalves.dev.ritmo.task.repository;

import br.com.pietroalves.dev.ritmo.task.model.StatusCategory;
import br.com.pietroalves.dev.ritmo.task.model.Task;
import java.util.UUID;
import org.springframework.data.jpa.domain.Specification;

/**
 * Peças de filtro combináveis para a busca de tarefas (padrão Specification). Cada método é uma
 * condição pequena; o service junta as que precisar, sem escrever uma consulta por combinação.
 */
public final class TaskSpecifications {

    private TaskSpecifications() {}

    /** Obrigatória em toda busca: só tarefas do usuário. */
    public static Specification<Task> ownedBy(UUID userId) {
        return (root, query, cb) -> cb.equal(root.get("userId"), userId);
    }

    public static Specification<Task> hasStatus(StatusCategory status) {
        return (root, query, cb) -> cb.equal(root.get("status"), status);
    }

    public static Specification<Task> inProject(UUID projectId) {
        return (root, query, cb) -> cb.equal(root.get("projectId"), projectId);
    }

    public static Specification<Task> inArea(UUID areaId) {
        return (root, query, cb) -> cb.equal(root.get("areaId"), areaId);
    }
}
