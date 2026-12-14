package br.com.pietroalves.dev.ritmo.task.model;

import static br.com.pietroalves.dev.ritmo.support.TestFixtures.NOW;
import static org.assertj.core.api.Assertions.assertThat;

import java.time.Duration;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class TaskTest {

    private final UUID userId = UUID.randomUUID();
    private final UUID boardId = UUID.randomUUID();
    private final BoardColumn todo = new BoardColumn(userId, boardId, "A fazer", StatusCategory.TODO, 2000);
    private final BoardColumn done = new BoardColumn(userId, boardId, "Concluído", StatusCategory.DONE, 5000);

    @Test
    void takesItsStatusFromTheColumn() {
        Task task = new Task(userId, "Estudar", todo, 1000, NOW);

        assertThat(task.getStatus()).isEqualTo(StatusCategory.TODO);
        assertThat(task.getBoardId()).isEqualTo(boardId);
        assertThat(task.getCompletedAt()).isNull();
    }

    @Test
    void recordsCompletionWhenMovedToDone() {
        Task task = new Task(userId, "Estudar", todo, 1000, NOW);

        task.moveTo(done, 1000, NOW);

        assertThat(task.getStatus()).isEqualTo(StatusCategory.DONE);
        assertThat(task.getCompletedAt()).isEqualTo(NOW);
    }

    @Test
    void keepsTheOriginalCompletionTimeIfMovedWithinDone() {
        Task task = new Task(userId, "Estudar", done, 1000, NOW);

        task.moveTo(done, 2000, NOW.plus(Duration.ofDays(1)));

        assertThat(task.getCompletedAt()).isEqualTo(NOW);
    }

    @Test
    void clearsCompletionWhenReopened() {
        Task task = new Task(userId, "Estudar", done, 1000, NOW);

        task.moveTo(todo, 1000, NOW);

        assertThat(task.getStatus()).isEqualTo(StatusCategory.TODO);
        assertThat(task.getCompletedAt()).isNull();
    }

    @Test
    void defaultsPriorityToNone() {
        Task task = new Task(userId, "Estudar", todo, 1000, NOW);

        task.update("Estudar", null, null, null, null, null, null, java.util.List.of("a"), null);

        assertThat(task.getPriority()).isEqualTo(Priority.NONE);
        assertThat(task.getTags()).containsExactly("a");
    }
}
