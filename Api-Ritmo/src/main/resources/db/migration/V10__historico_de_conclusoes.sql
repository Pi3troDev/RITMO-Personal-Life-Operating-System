-- Histórico de tarefas concluídas, usado no desempenho da semana e do mês.
-- Fica à parte de "tasks" para sobreviver à exclusão da tarefa (por isso task_id não é chave estrangeira).
-- Não guarda título nem texto: só quando, de que área e quanto tempo era a estimativa.
CREATE TABLE task_completions (
    task_id      UUID        PRIMARY KEY,
    user_id      UUID        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    area_id      UUID        REFERENCES areas (id) ON DELETE SET NULL,
    completed_at TIMESTAMPTZ NOT NULL,
    minutes      INTEGER
);

CREATE INDEX ix_task_completions_user ON task_completions (user_id, completed_at);

-- O que já estava concluído entra no histórico.
INSERT INTO task_completions (task_id, user_id, area_id, completed_at, minutes)
SELECT id, user_id, area_id, completed_at, estimate_minutes
FROM tasks
WHERE completed_at IS NOT NULL;
