package br.com.pietroalves.dev.ritmo.task.service;

import br.com.pietroalves.dev.ritmo.task.model.Task;
import br.com.pietroalves.dev.ritmo.task.model.TaskCompletion;
import br.com.pietroalves.dev.ritmo.task.repository.TaskCompletionRepository;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Mantém o histórico de conclusões em dia com as tarefas. */
@Service
public class CompletionService {

    private final TaskCompletionRepository completions;

    public CompletionService(TaskCompletionRepository completions) {
        this.completions = completions;
    }

    /** Concluída: grava ou atualiza o registro. Reaberta: o registro sai. */
    @Transactional
    public void sync(Task task) {
        if (task.getCompletedAt() == null) {
            completions.findById(task.getId()).ifPresent(completions::delete);
            return;
        }
        TaskCompletion completion = completions.findById(task.getId())
                .orElseGet(() -> new TaskCompletion(task.getId(), task.getUserId()));
        completion.copyFrom(task);
        completions.save(completion);
    }

    /** O que o usuário concluiu em [from, to), inclusive tarefas já excluídas. */
    @Transactional(readOnly = true)
    public List<TaskCompletion> between(UUID userId, Instant from, Instant to) {
        return completions.findBetween(userId, from, to);
    }
}
