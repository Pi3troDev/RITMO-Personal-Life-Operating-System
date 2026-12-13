CREATE TABLE goals (
    id              UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID          NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    name            VARCHAR(120)  NOT NULL,
    description     VARCHAR(2000),
    category        VARCHAR(16)   NOT NULL CHECK (category IN
        ('financial','professional','academic','intellectual','health','spiritual','personal','relationships')),
    color           VARCHAR(10)   NOT NULL CHECK (color IN ('jade','violet','sky','coral','amber','green','pink','gray')),
    icon            VARCHAR(24)   NOT NULL,
    area_id         UUID          REFERENCES areas (id) ON DELETE SET NULL,
    status          VARCHAR(10)   NOT NULL CHECK (status IN ('active','paused','completed','archived')),
    target_date     DATE,
    progress_mode   VARCHAR(10)   NOT NULL CHECK (progress_mode IN ('manual','milestones','metric')),
    manual_progress INTEGER       NOT NULL DEFAULT 0 CHECK (manual_progress BETWEEN 0 AND 100),
    metric_kind     VARCHAR(6)    CHECK (metric_kind IN ('money','hours','count')),
    metric_current  NUMERIC(16,2) NOT NULL DEFAULT 0 CHECK (metric_current >= 0),
    metric_target   NUMERIC(16,2) CHECK (metric_target > 0),
    metric_unit     VARCHAR(20),
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ   NOT NULL DEFAULT now()
);

CREATE INDEX ix_goals_user ON goals (user_id, created_at);

CREATE TABLE goal_milestones (
    id       UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    goal_id  UUID         NOT NULL REFERENCES goals (id) ON DELETE CASCADE,
    title    VARCHAR(200) NOT NULL,
    due_date DATE,
    done_at  TIMESTAMPTZ,
    position INTEGER      NOT NULL
);

CREATE INDEX ix_goal_milestones_goal ON goal_milestones (goal_id, position);

-- Apagar um objetivo não apaga o que se fez por ele: só desfaz o vínculo.
ALTER TABLE habits ADD COLUMN goal_id UUID REFERENCES goals (id) ON DELETE SET NULL;
ALTER TABLE tasks ADD COLUMN goal_id UUID REFERENCES goals (id) ON DELETE SET NULL;
CREATE INDEX ix_tasks_goal ON tasks (goal_id) WHERE goal_id IS NOT NULL;
