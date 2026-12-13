-- Post-its do Meu Dia.
CREATE TABLE post_its (
    id         UUID         PRIMARY KEY,
    user_id    UUID         NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    content    VARCHAR(500) NOT NULL,
    color      VARCHAR(10)  NOT NULL
        CHECK (color IN ('jade', 'violet', 'sky', 'coral', 'amber', 'green', 'pink', 'gray')),
    pinned     BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX ix_post_its_user ON post_its (user_id, pinned, created_at);

-- Reflexão e humor: no máximo um registro por dia.
CREATE TABLE daily_reflections (
    user_id      UUID          NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    day          DATE          NOT NULL,
    accomplished VARCHAR(4000) NOT NULL,
    pending      VARCHAR(4000) NOT NULL,
    learned      VARCHAR(4000) NOT NULL,
    improve      VARCHAR(4000) NOT NULL,
    mood         VARCHAR(10) CHECK (mood IN ('great', 'good', 'neutral', 'hard', 'very_hard')),
    updated_at   TIMESTAMPTZ   NOT NULL,
    PRIMARY KEY (user_id, day)
);
