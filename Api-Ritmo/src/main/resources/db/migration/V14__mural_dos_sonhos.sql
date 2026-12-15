-- Mural dos Sonhos: o sonho e, à parte, a foto dele.
CREATE TABLE dreams (
    id              UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID          NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    title           VARCHAR(120)  NOT NULL,
    why             VARCHAR(2000) NOT NULL DEFAULT '',
    target_date     DATE,
    -- Apagar o objetivo não apaga o sonho: só desfaz o vínculo.
    goal_id         UUID          REFERENCES goals (id) ON DELETE SET NULL,
    manual_progress INTEGER       NOT NULL DEFAULT 0 CHECK (manual_progress BETWEEN 0 AND 100),
    achieved_at     TIMESTAMPTZ,
    -- Nulo = sem foto. Muda a cada troca, para o navegador não mostrar a antiga.
    image_version   UUID,
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT now()
);

CREATE INDEX ix_dreams_user ON dreams (user_id, created_at);
CREATE INDEX ix_dreams_goal ON dreams (goal_id) WHERE goal_id IS NOT NULL;

-- A foto fica em outra tabela para a lista de sonhos não carregar os bytes. É sempre um JPEG
-- regravado pelo servidor, sem metadados.
CREATE TABLE dream_images (
    dream_id UUID  PRIMARY KEY REFERENCES dreams (id) ON DELETE CASCADE,
    data     BYTEA NOT NULL
);
