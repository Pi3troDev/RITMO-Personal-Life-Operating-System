-- ───────────────────────────── integração com o Google Calendar ─────────────────────────────

-- A conexão de um usuário com a conta Google dele. Só existe quando ele clicou em "Conectar".
CREATE TABLE google_connections (
    user_id           UUID         PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
    -- Só para mostrar "conectado como fulano@gmail.com"; não é usado para decidir nada.
    google_email      VARCHAR(320),
    -- O refresh token do Google, CIFRADO (AES-256-GCM). Nunca guardamos em texto puro.
    refresh_token_enc TEXT         NOT NULL,
    scope             VARCHAR(500) NOT NULL,
    created_at        TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at        TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- Cada clique em "Conectar" cria um "state": um código aleatório de uso único que prova que a
-- volta do Google foi iniciada por nós (e por qual usuário). Guardamos só o hash dele.
CREATE TABLE google_oauth_states (
    state_hash        VARCHAR(64)  PRIMARY KEY,
    user_id           UUID         NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    -- PKCE: segredo que só nós sabemos, enviado ao Google na troca do código. Cifrado.
    code_verifier_enc TEXT         NOT NULL,
    expires_at        TIMESTAMPTZ  NOT NULL
);

CREATE INDEX ix_google_oauth_states_expires ON google_oauth_states (expires_at);
