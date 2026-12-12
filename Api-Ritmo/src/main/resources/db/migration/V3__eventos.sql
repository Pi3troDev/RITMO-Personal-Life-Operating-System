-- ───────────────────────────── agenda: eventos ─────────────────────────────
-- Um evento recorrente é UMA linha só: as ocorrências são calculadas na hora de montar a agenda.

CREATE TABLE events (
    id               UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id          UUID         NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    -- Apagar a área não apaga o evento: só tira o vínculo.
    area_id          UUID         REFERENCES areas (id) ON DELETE SET NULL,
    title            VARCHAR(200) NOT NULL,
    description      TEXT,
    location         VARCHAR(200),
    starts_at        TIMESTAMPTZ  NOT NULL,
    ends_at          TIMESTAMPTZ  NOT NULL,
    all_day          BOOLEAN      NOT NULL DEFAULT FALSE,
    -- Regra de repetição no padrão RRULE (a API aceita só FREQ=DAILY/WEEKLY e BYDAY).
    recurrence       VARCHAR(100),
    -- "Lembrar N minutos antes"; nulo = sem lembrete.
    reminder_minutes INTEGER      CHECK (reminder_minutes >= 0),
    status           VARCHAR(20)  NOT NULL DEFAULT 'scheduled'
        CHECK (status IN ('scheduled', 'done', 'cancelled')),
    created_at       TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at       TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CHECK (ends_at > starts_at)
);

-- Atalho para a consulta principal: "eventos deste usuário a partir de tal data".
CREATE INDEX ix_events_user_start ON events (user_id, starts_at);
