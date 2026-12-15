-- Estudos: trilhas (assuntos), tópicos (o que se planeja estudar) e sessões (o que se estudou).
CREATE TABLE study_tracks (
    id                    UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id               UUID          NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    name                  VARCHAR(120)  NOT NULL,
    description           VARCHAR(2000),
    color                 VARCHAR(10)   NOT NULL CHECK (color IN
        ('jade','violet','sky','coral','amber','green','pink','gray')),
    -- Apagar o objetivo não apaga a trilha: só desfaz o vínculo.
    goal_id               UUID          REFERENCES goals (id) ON DELETE SET NULL,
    weekly_target_minutes INTEGER       CHECK (weekly_target_minutes BETWEEN 1 AND 10080),
    status                VARCHAR(10)   NOT NULL CHECK (status IN ('active','paused','completed')),
    created_at            TIMESTAMPTZ   NOT NULL DEFAULT now()
);

CREATE INDEX ix_study_tracks_user ON study_tracks (user_id, created_at);
CREATE INDEX ix_study_tracks_goal ON study_tracks (goal_id) WHERE goal_id IS NOT NULL;

CREATE TABLE study_topics (
    id           UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id      UUID         NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    track_id     UUID         NOT NULL REFERENCES study_tracks (id) ON DELETE CASCADE,
    title        VARCHAR(200) NOT NULL,
    status       VARCHAR(10)  NOT NULL CHECK (status IN ('planned','studying','done')),
    planned_for  DATE,
    link         VARCHAR(500),
    completed_at TIMESTAMPTZ,
    created_at   TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX ix_study_topics_user ON study_topics (user_id, created_at);
CREATE INDEX ix_study_topics_track ON study_topics (track_id);

-- O que foi estudado é histórico: apagar a trilha ou o tópico só solta o vínculo, o tempo fica.
CREATE TABLE study_sessions (
    id         UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id    UUID          NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    track_id   UUID          REFERENCES study_tracks (id) ON DELETE SET NULL,
    topic_id   UUID          REFERENCES study_topics (id) ON DELETE SET NULL,
    day        DATE          NOT NULL,
    minutes    INTEGER       NOT NULL CHECK (minutes BETWEEN 1 AND 1440),
    title      VARCHAR(200)  NOT NULL,
    notes      VARCHAR(4000) NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ   NOT NULL DEFAULT now()
);

CREATE INDEX ix_study_sessions_user_day ON study_sessions (user_id, day);
CREATE INDEX ix_study_sessions_track ON study_sessions (track_id) WHERE track_id IS NOT NULL;
CREATE INDEX ix_study_sessions_topic ON study_sessions (topic_id) WHERE topic_id IS NOT NULL;
