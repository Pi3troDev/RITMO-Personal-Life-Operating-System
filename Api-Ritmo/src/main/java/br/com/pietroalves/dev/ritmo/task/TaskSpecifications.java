package br.com.pietroalves.dev.ritmo.task;

import java.util.UUID;
import org.springframework.data.jpa.domain.Specification;

/**
 * Peças de filtro combináveis para a busca de tarefas (padrão Specification). Cada método é uma
 * condição pequena; o service junta as que precisar, sem escrever uma consulta por combinação.
 */
final class TaskSpecifications {

    private TaskSpecifications() {}

    /** Obrigatória em toda busca: só tarefas do usuário. */
    static Specification<Task> ownedBy(UUID userId) {
        return (root, query, cb) -> cb.equal(root.get("userId"), userId);
    }

    static Specification<Task> hasStatus(StatusCategory status) {
        return (root, query, cb) -> cb.equal(root.get("status"), status);
    }

    static Specification<Task> inProject(UUID projectId) {
        return (root, query, cb) -> cb.equal(root.get("projectId"), projectId);
    }

    static Specification<Task> inArea(UUID areaId) {
        return (root, query, cb) -> cb.equal(root.get("areaId"), areaId);
    }
}
