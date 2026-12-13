CREATE TABLE habits (
    id             UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id        UUID          NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    name           VARCHAR(80)   NOT NULL,
    icon           VARCHAR(24)   NOT NULL,
    color          VARCHAR(10)   NOT NULL CHECK (color IN ('jade','violet','sky','coral','amber','green','pink','gray')),
    area_id        UUID          REFERENCES areas (id) ON DELETE SET NULL,
    -- Dias escolhidos, um bit por dia (bit 0 = domingo).
    weekdays       INTEGER       NOT NULL CHECK (weekdays BETWEEN 1 AND 127),
    target_type    VARCHAR(10)   NOT NULL CHECK (target_type IN ('check','duration','quantity')),
    target_value   INTEGER       CHECK (target_value BETWEEN 1 AND 100000),
    target_unit    VARCHAR(20),
    suggested_time TIME,
    notes          VARCHAR(2000),
    status         VARCHAR(10)   NOT NULL CHECK (status IN ('active','paused','archived')),
    created_at     TIMESTAMPTZ   NOT NULL DEFAULT now()
);

CREATE INDEX ix_habits_user ON habits (user_id, created_at);

-- A regra que valia em cada época: mudar os dias (ou pausar, com 0) não reescreve o passado.
CREATE TABLE habit_schedules (
    habit_id   UUID    NOT NULL REFERENCES habits (id) ON DELETE CASCADE,
    valid_from DATE    NOT NULL,
    weekdays   INTEGER NOT NULL CHECK (weekdays BETWEEN 0 AND 127),
    PRIMARY KEY (habit_id, valid_from)
);

-- Não existe "falhou": dia sem registro simplesmente não tem linha aqui.
CREATE TABLE habit_checkins (
    habit_id UUID        NOT NULL REFERENCES habits (id) ON DELETE CASCADE,
    day      DATE        NOT NULL,
    status   VARCHAR(10) NOT NULL CHECK (status IN ('done','partial','skipped')),
    amount   INTEGER     CHECK (amount BETWEEN 1 AND 100000),
    PRIMARY KEY (habit_id, day)
);
