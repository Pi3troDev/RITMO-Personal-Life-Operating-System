-- Projetos do usuário e o vínculo (opcional) das tarefas com eles.
CREATE TABLE projects (
    id             UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id        UUID          NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    -- Apagar a área não apaga o projeto: só tira o vínculo.
    area_id        UUID          REFERENCES areas (id) ON DELETE SET NULL,
    name           VARCHAR(100)  NOT NULL,
    description    VARCHAR(2000),
    status         VARCHAR(20)   NOT NULL DEFAULT 'active'
        CHECK (status IN ('active', 'paused', 'completed', 'archived')),
    due_date       DATE,
    site_url       VARCHAR(500),
    repository_url VARCHAR(500),
    created_at     TIMESTAMPTZ   NOT NULL DEFAULT now(),
    updated_at     TIMESTAMPTZ   NOT NULL DEFAULT now()
);

CREATE INDEX ix_projects_user ON projects (user_id, status);

-- O logo fica em tabela própria: assim listar projetos não carrega os bytes das imagens.
CREATE TABLE project_logos (
    project_id   UUID        PRIMARY KEY REFERENCES projects (id) ON DELETE CASCADE,
    content_type VARCHAR(20) NOT NULL CHECK (content_type IN ('image/png', 'image/jpeg', 'image/webp')),
    data         BYTEA       NOT NULL CHECK (octet_length(data) <= 1048576),
    updated_at   TIMESTAMPTZ NOT NULL
);

-- Apagar o projeto não apaga as tarefas: só desfaz o vínculo.
ALTER TABLE tasks
    ADD COLUMN project_id UUID REFERENCES projects (id) ON DELETE SET NULL;

CREATE INDEX ix_tasks_user_project ON tasks (user_id, project_id);
