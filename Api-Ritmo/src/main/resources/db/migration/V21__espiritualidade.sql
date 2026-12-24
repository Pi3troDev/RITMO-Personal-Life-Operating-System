-- Espiritualidade: capítulos lidos, meta de leitura, pedidos e momentos de oração, jejuns,
-- devocionais, versículos guardados e gratidão. São dados sensíveis (crença religiosa): toda
-- consulta filtra pelo dono, e apagar a conta apaga tudo.

-- Um capítulo marcado como lido. O livro é o código USFM (ex.: JHN).
CREATE TABLE bible_chapters (
    id      UUID       PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID       NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    book    VARCHAR(3) NOT NULL,
    chapter INTEGER    NOT NULL CHECK (chapter BETWEEN 1 AND 150),
    read_on DATE       NOT NULL,
    UNIQUE (user_id, book, chapter)
);

-- A meta de leitura: uma por pessoa.
CREATE TABLE bible_plans (
    user_id     UUID        PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
    scope       VARCHAR(16) NOT NULL CHECK (scope IN ('bible', 'old_testament', 'new_testament')),
    target_date DATE        NOT NULL
);

CREATE TABLE prayer_requests (
    id          UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID          NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    title       VARCHAR(200)  NOT NULL,
    details     VARCHAR(4000) NOT NULL DEFAULT '',
    status      VARCHAR(16)   NOT NULL CHECK (status IN ('active', 'answered', 'archived')),
    testimony   VARCHAR(4000) NOT NULL DEFAULT '',
    answered_on DATE,
    created_at  TIMESTAMPTZ   NOT NULL DEFAULT now()
);

CREATE INDEX ix_prayer_requests_user ON prayer_requests (user_id, created_at);

CREATE TABLE prayer_logs (
    id         UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id    UUID          NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    request_id UUID          REFERENCES prayer_requests (id) ON DELETE SET NULL,
    prayed_on  DATE          NOT NULL,
    minutes    INTEGER       CHECK (minutes BETWEEN 1 AND 1440),
    note       VARCHAR(2000) NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ   NOT NULL DEFAULT now()
);

CREATE INDEX ix_prayer_logs_user ON prayer_logs (user_id, prayed_on);

CREATE TABLE fasts (
    id         UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id    UUID          NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    type       VARCHAR(60)   NOT NULL,
    started_at TIMESTAMPTZ   NOT NULL,
    ended_at   TIMESTAMPTZ,
    purpose    VARCHAR(500)  NOT NULL DEFAULT '',
    notes      VARCHAR(2000) NOT NULL DEFAULT '',
    CHECK (ended_at >= started_at)
);

CREATE INDEX ix_fasts_user ON fasts (user_id, started_at);
-- Só um jejum em andamento por pessoa, mesmo com dois pedidos ao mesmo tempo.
CREATE UNIQUE INDEX ux_fasts_ongoing ON fasts (user_id) WHERE ended_at IS NULL;

-- O devocional do dia: um por pessoa por dia.
CREATE TABLE devotionals (
    id          UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID          NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    day         DATE          NOT NULL,
    passage     VARCHAR(200)  NOT NULL DEFAULT '',
    message     VARCHAR(4000) NOT NULL DEFAULT '',
    application VARCHAR(4000) NOT NULL DEFAULT '',
    UNIQUE (user_id, day)
);

-- O texto é digitado pela própria pessoa; o sistema não traz nenhuma tradução da Bíblia.
CREATE TABLE saved_verses (
    id         UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id    UUID          NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    reference  VARCHAR(120)  NOT NULL,
    text       VARCHAR(2000) NOT NULL,
    note       VARCHAR(2000) NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ   NOT NULL DEFAULT now()
);

CREATE INDEX ix_saved_verses_user ON saved_verses (user_id, created_at);

CREATE TABLE gratitude_entries (
    id         UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id    UUID          NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    day        DATE          NOT NULL,
    text       VARCHAR(2000) NOT NULL,
    created_at TIMESTAMPTZ   NOT NULL DEFAULT now()
);

CREATE INDEX ix_gratitude_entries_user ON gratitude_entries (user_id, day);
