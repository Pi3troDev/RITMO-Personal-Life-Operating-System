-- Dev Space: mapa de habilidades, diário de bugs, ideias de projetos, vagas e quadros.
-- Tudo tem dono e some junto com a conta.

-- O catálogo de habilidades é fixo no front: aqui fica só o que o usuário marcou ou criou.
CREATE TABLE dev_skills (
    id          UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID         NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    catalog_key VARCHAR(60),
    area        VARCHAR(10)  NOT NULL CHECK (area IN ('backend','frontend','aws','tools')),
    name        VARCHAR(80)  NOT NULL,
    status      VARCHAR(12)  NOT NULL CHECK (status IN ('not_started','studying','known')),
    known_at    TIMESTAMPTZ,
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX ix_dev_skills_user ON dev_skills (user_id, created_at);
-- Um item do catálogo aparece no máximo uma vez por usuário.
CREATE UNIQUE INDEX ux_dev_skills_catalog ON dev_skills (user_id, catalog_key) WHERE catalog_key IS NOT NULL;

CREATE TABLE dev_bugs (
    id         UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id    UUID          NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    title      VARCHAR(160)  NOT NULL,
    problem    VARCHAR(4000) NOT NULL,
    cause      VARCHAR(4000) NOT NULL DEFAULT '',
    solution   VARCHAR(4000) NOT NULL DEFAULT '',
    code       VARCHAR(8000) NOT NULL DEFAULT '',
    language   VARCHAR(30)   NOT NULL DEFAULT '',
    tags       TEXT[]        NOT NULL DEFAULT '{}',
    -- Apagar o projeto não apaga o registro: só desfaz o vínculo.
    project_id UUID          REFERENCES projects (id) ON DELETE SET NULL,
    solved_on  DATE,
    created_at TIMESTAMPTZ   NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ   NOT NULL DEFAULT now()
);

CREATE INDEX ix_dev_bugs_user ON dev_bugs (user_id, created_at);
CREATE INDEX ix_dev_bugs_project ON dev_bugs (project_id) WHERE project_id IS NOT NULL;

CREATE TABLE dev_ideas (
    id          UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID          NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    title       VARCHAR(120)  NOT NULL,
    description VARCHAR(2000) NOT NULL DEFAULT '',
    stack       TEXT[]        NOT NULL DEFAULT '{}',
    project_id  UUID          REFERENCES projects (id) ON DELETE SET NULL,
    created_at  TIMESTAMPTZ   NOT NULL DEFAULT now()
);

CREATE INDEX ix_dev_ideas_user ON dev_ideas (user_id, created_at);
CREATE INDEX ix_dev_ideas_project ON dev_ideas (project_id) WHERE project_id IS NOT NULL;

CREATE TABLE dev_jobs (
    id         UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id    UUID          NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    company    VARCHAR(120)  NOT NULL,
    role       VARCHAR(120)  NOT NULL,
    link       VARCHAR(500),
    status     VARCHAR(10)   NOT NULL CHECK (status IN ('wishlist','applied','interview','offer','rejected')),
    applied_on DATE,
    notes      VARCHAR(4000) NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ   NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ   NOT NULL DEFAULT now()
);

CREATE INDEX ix_dev_jobs_user ON dev_jobs (user_id, created_at);

-- O desenho do quadro é um JSON já validado e regravado pelo servidor. node_count evita abrir o
-- desenho para montar a lista; version barra a gravação por cima de outra aba.
CREATE TABLE dev_boards (
    id         UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id    UUID         NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    name       VARCHAR(120) NOT NULL,
    document   TEXT         NOT NULL CHECK (octet_length(document) <= 512000),
    node_count INTEGER      NOT NULL CHECK (node_count BETWEEN 0 AND 500),
    version    BIGINT       NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX ix_dev_boards_user ON dev_boards (user_id, updated_at);
