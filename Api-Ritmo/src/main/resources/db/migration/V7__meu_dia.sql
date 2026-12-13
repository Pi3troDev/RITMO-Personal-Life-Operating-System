-- Foco do dia: até 3 tarefas por dia (o limite é conferido pela API).
CREATE TABLE daily_focus (
    user_id  UUID     NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    day      DATE     NOT NULL,
    task_id  UUID     NOT NULL REFERENCES tasks (id) ON DELETE CASCADE,
    position SMALLINT NOT NULL,
    PRIMARY KEY (user_id, day, task_id)
);

CREATE INDEX ix_daily_focus_task ON daily_focus (task_id);

-- Atalhos do usuário (links dele, mostrados no Meu Dia).
CREATE TABLE shortcuts (
    id         UUID          PRIMARY KEY,
    user_id    UUID          NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    title      VARCHAR(40)   NOT NULL,
    url        VARCHAR(2000) NOT NULL,
    created_at TIMESTAMPTZ   NOT NULL DEFAULT now()
);

CREATE INDEX ix_shortcuts_user ON shortcuts (user_id, created_at);
