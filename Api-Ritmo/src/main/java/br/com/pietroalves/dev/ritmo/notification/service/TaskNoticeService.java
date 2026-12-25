package br.com.pietroalves.dev.ritmo.notification.service;

import br.com.pietroalves.dev.ritmo.notification.model.Notice;
import br.com.pietroalves.dev.ritmo.notification.model.NoticeType;
import br.com.pietroalves.dev.ritmo.notification.repository.PendingTaskRepository;
import br.com.pietroalves.dev.ritmo.task.model.StatusCategory;
import java.util.List;
import java.util.Set;
import org.springframework.data.domain.Limit;
import org.springframework.stereotype.Service;

/** Tarefas atrasadas e com prazo hoje. */
@Service
public class TaskNoticeService implements NoticeSource {

    /** Teto de leitura, para uma conta com muitas tarefas antigas não pesar em cada consulta. */
    private static final int MAX_READ = 200;

    private final PendingTaskRepository tasks;

    public TaskNoticeService(PendingTaskRepository tasks) {
        this.tasks = tasks;
    }

    @Override
    public Set<NoticeType> types() {
        return Set.of(NoticeType.TASK);
    }

    @Override
    public List<Notice> find(NoticeContext context) {
        return tasks.findDueUntil(context.userId(), context.today(), StatusCategory.DONE, Limit.of(MAX_READ))
                .stream()
                // As atrasadas aparecem sempre; as de hoje, só a partir do horário escolhido.
                .filter(task -> task.getDueDate().isBefore(context.today()) || context.dayStarted())
                .map(task -> new Notice(
                        NoticeType.TASK,
                        task.getId().toString(),
                        context.today().toString(),
                        task.getTitle(),
                        task.getDueDate(),
                        null,
                        task.getDueDate().isBefore(context.today())))
                .toList();
    }
}
