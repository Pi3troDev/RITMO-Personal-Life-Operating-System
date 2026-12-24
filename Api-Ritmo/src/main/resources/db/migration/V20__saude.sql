-- Saúde: plano de treino da semana, treinos feitos, água, sono, refeições e as metas pessoais.
-- São dados sensíveis: tudo pertence a um usuário e é apagado junto com a conta.

-- O que está planejado para cada dia da semana (1 = segunda ... 7 = domingo).
CREATE TABLE workout_plan_days (
    id      UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID          NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    weekday INTEGER       NOT NULL CHECK (weekday BETWEEN 1 AND 7),
    title   VARCHAR(80)   NOT NULL,
    type    VARCHAR(16)   NOT NULL CHECK (type IN ('strength', 'walk', 'cardio', 'other')),
    details VARCHAR(2000) NOT NULL DEFAULT '',
    UNIQUE (user_id, weekday)
);

-- Um treino ou caminhada feitos.
CREATE TABLE workout_logs (
    id               UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id          UUID          NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    done_on          DATE          NOT NULL,
    type             VARCHAR(16)   NOT NULL CHECK (type IN ('strength', 'walk', 'cardio', 'other')),
    title            VARCHAR(80)   NOT NULL,
    duration_minutes INTEGER       NOT NULL CHECK (duration_minutes BETWEEN 1 AND 1440),
    distance_meters  INTEGER       CHECK (distance_meters BETWEEN 1 AND 1000000),
    effort           INTEGER       CHECK (effort BETWEEN 1 AND 5),
    notes            VARCHAR(2000) NOT NULL DEFAULT '',
    created_at       TIMESTAMPTZ   NOT NULL DEFAULT now()
);

CREATE INDEX ix_workout_logs_user ON workout_logs (user_id, done_on);

-- O total de água de cada dia.
CREATE TABLE water_days (
    id       UUID    PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id  UUID    NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    drank_on DATE    NOT NULL,
    total_ml INTEGER NOT NULL CHECK (total_ml BETWEEN 0 AND 10000),
    UNIQUE (user_id, drank_on)
);

-- Uma noite por dia, identificada pelo dia em que a pessoa acordou.
CREATE TABLE sleep_logs (
    id        UUID    PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id   UUID    NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    woke_on   DATE    NOT NULL,
    bed_time  TIME    NOT NULL,
    wake_time TIME    NOT NULL,
    quality   INTEGER CHECK (quality BETWEEN 1 AND 5),
    CHECK (bed_time <> wake_time),
    UNIQUE (user_id, woke_on)
);

-- O que foi comido em cada refeição, em texto livre. Sem calorias.
CREATE TABLE meals (
    id          UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID         NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    eaten_on    DATE         NOT NULL,
    kind        VARCHAR(16)  NOT NULL CHECK (kind IN ('breakfast', 'lunch', 'dinner', 'snack')),
    description VARCHAR(500) NOT NULL,
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX ix_meals_user ON meals (user_id, eaten_on);

-- As metas que a própria pessoa escolhe. Nulo = sem meta; o sistema não sugere valores.
CREATE TABLE health_goals (
    user_id         UUID    PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
    water_goal_ml   INTEGER CHECK (water_goal_ml BETWEEN 100 AND 10000),
    weekly_workouts INTEGER CHECK (weekly_workouts BETWEEN 1 AND 21)
);
