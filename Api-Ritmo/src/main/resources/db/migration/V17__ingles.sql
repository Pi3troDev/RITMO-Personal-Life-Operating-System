-- Centro de Inglês: cartões de vocabulário (revisão espaçada), prática, diário de escrita, registro de
-- aulas, configurações e o contador diário de revisões.
-- Tudo tem dono e some junto com a conta (ON DELETE CASCADE).

CREATE TABLE english_cards (
    id               UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id          UUID          NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    kind             VARCHAR(12)   NOT NULL CHECK (kind IN ('word','phrase','phrasal_verb','expression')),
    term             VARCHAR(200)  NOT NULL,
    meaning          VARCHAR(500)  NOT NULL,
    example          VARCHAR(500)  NOT NULL DEFAULT '',
    note             VARCHAR(500)  NOT NULL DEFAULT '',
    tags             TEXT[]        NOT NULL DEFAULT '{}',
    -- Estado da revisão espaçada. ease sempre com 2 casas; intervalo 0 = cartão novo.
    ease             NUMERIC(3,2)  NOT NULL DEFAULT 2.50 CHECK (ease BETWEEN 1.30 AND 3.00),
    interval_days    INTEGER       NOT NULL DEFAULT 0 CHECK (interval_days BETWEEN 0 AND 36500),
    reps             INTEGER       NOT NULL DEFAULT 0 CHECK (reps >= 0),
    lapses           INTEGER       NOT NULL DEFAULT 0 CHECK (lapses >= 0),
    due_on           DATE          NOT NULL,
    last_reviewed_on DATE,
    created_at       TIMESTAMPTZ   NOT NULL DEFAULT now()
);

CREATE INDEX ix_english_cards_user_due ON english_cards (user_id, due_on);
CREATE INDEX ix_english_cards_user_created ON english_cards (user_id, created_at);
-- O termo é único por usuário sem diferenciar maiúsculas.
CREATE UNIQUE INDEX ux_english_cards_term ON english_cards (user_id, lower(term));

CREATE TABLE english_practice (
    id         UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id    UUID         NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    day        DATE         NOT NULL,
    skill      VARCHAR(9)   NOT NULL CHECK (skill IN ('listening','reading','speaking','writing')),
    minutes    INTEGER      NOT NULL CHECK (minutes BETWEEN 1 AND 600),
    note       VARCHAR(300) NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX ix_english_practice_user_day ON english_practice (user_id, day);

CREATE TABLE english_entries (
    id         UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id    UUID          NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    day        DATE          NOT NULL,
    prompt     VARCHAR(200)  NOT NULL DEFAULT '',
    text       VARCHAR(4000) NOT NULL,
    word_count INTEGER       NOT NULL CHECK (word_count BETWEEN 1 AND 4000),
    created_at TIMESTAMPTZ   NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ   NOT NULL DEFAULT now()
);

CREATE INDEX ix_english_entries_user_day ON english_entries (user_id, day);

-- As aulas são eventos do Google Calendar (o app só lê). Aqui fica o que se aprendeu em cada uma.
CREATE TABLE english_lessons (
    id         UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id    UUID          NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    day        DATE          NOT NULL,
    title      VARCHAR(160)  NOT NULL,
    minutes    INTEGER       NOT NULL CHECK (minutes BETWEEN 1 AND 300),
    event_ref  VARCHAR(120),
    learned    VARCHAR(2000) NOT NULL DEFAULT '',
    mistakes   VARCHAR(2000) NOT NULL DEFAULT '',
    next_steps VARCHAR(1000) NOT NULL DEFAULT '',
    rating     INTEGER       CHECK (rating BETWEEN 1 AND 5),
    created_at TIMESTAMPTZ   NOT NULL DEFAULT now()
);

CREATE INDEX ix_english_lessons_user_day ON english_lessons (user_id, day);
-- A mesma aula (evento + dia) não é registrada duas vezes.
CREATE UNIQUE INDEX ux_english_lessons_event ON english_lessons (user_id, event_ref, day)
    WHERE event_ref IS NOT NULL;

-- Uma linha por usuário; sem linha vale o padrão definido na API.
CREATE TABLE english_settings (
    user_id             UUID        PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
    class_keywords      TEXT[]      NOT NULL DEFAULT '{}',
    weekly_goal_minutes INTEGER     CHECK (weekly_goal_minutes BETWEEN 0 AND 3000),
    level               VARCHAR(2)  NOT NULL CHECK (level IN ('a1','a2','b1','b2','c1','c2')),
    target_level        VARCHAR(2)  NOT NULL CHECK (target_level IN ('a1','a2','b1','b2','c1','c2')),
    target_date         DATE,
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Quantas revisões o usuário fez em cada dia (alimenta o resumo e a sequência).
CREATE TABLE english_review_days (
    user_id UUID   NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    day     DATE   NOT NULL,
    reviews BIGINT NOT NULL CHECK (reviews >= 1),
    PRIMARY KEY (user_id, day)
);
