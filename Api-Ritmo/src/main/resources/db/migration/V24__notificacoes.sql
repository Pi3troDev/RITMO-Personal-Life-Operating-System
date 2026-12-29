-- Notificações: os avisos são calculados na leitura; só ficam as preferências e o que foi lido ou dispensado.

CREATE TABLE notification_preferences (
    user_id       UUID    PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
    tasks         BOOLEAN NOT NULL DEFAULT TRUE,
    events        BOOLEAN NOT NULL DEFAULT TRUE,
    english       BOOLEAN NOT NULL DEFAULT TRUE,
    habits        BOOLEAN NOT NULL DEFAULT TRUE,
    bills         BOOLEAN NOT NULL DEFAULT TRUE,
    goals         BOOLEAN NOT NULL DEFAULT TRUE,
    finance_goals BOOLEAN NOT NULL DEFAULT TRUE,
    -- A partir de que horário (no fuso da pessoa) aparecem os lembretes do dia.
    day_start     TIME    NOT NULL DEFAULT '00:00'
);

CREATE TABLE notification_states (
    user_id    UUID        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    -- tipo:item:período; nunca o texto do aviso.
    notice_key VARCHAR(80) NOT NULL,
    dismissed  BOOLEAN     NOT NULL,
    marked_at  TIMESTAMPTZ NOT NULL,
    PRIMARY KEY (user_id, notice_key)
);
