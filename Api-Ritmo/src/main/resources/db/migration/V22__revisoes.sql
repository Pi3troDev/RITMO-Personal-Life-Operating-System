-- Revisões semanais e mensais: a reflexão escrita pela pessoa e, quando ela conclui a revisão, o
-- retrato dos números daquele período. São dados sensíveis (o retrato resume saúde, fé e dinheiro):
-- toda consulta filtra pelo dono, e apagar a conta apaga tudo.
CREATE TABLE reviews (
    id           UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id      UUID          NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    type         VARCHAR(8)    NOT NULL CHECK (type IN ('weekly', 'monthly')),
    period_start DATE          NOT NULL,
    period_end   DATE          NOT NULL,
    went_well    VARCHAR(4000) NOT NULL DEFAULT '',
    improve      VARCHAR(4000) NOT NULL DEFAULT '',
    next_focus   VARCHAR(4000) NOT NULL DEFAULT '',
    -- Nulos enquanto é rascunho: os números são calculados na hora.
    metrics      TEXT,
    completed_at TIMESTAMPTZ,
    updated_at   TIMESTAMPTZ   NOT NULL,
    CHECK (period_end >= period_start),
    CHECK ((completed_at IS NULL) = (metrics IS NULL)),
    -- Uma revisão por período. O índice também serve ao histórico (por dono, tipo e data).
    UNIQUE (user_id, type, period_start)
);
