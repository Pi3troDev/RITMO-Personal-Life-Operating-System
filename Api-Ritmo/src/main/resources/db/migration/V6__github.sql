-- Conexão do usuário com o GitHub (GitHub App, token em nome do usuário). Os tokens ficam cifrados.
CREATE TABLE github_connections (
    user_id           UUID         PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
    login             VARCHAR(100) NOT NULL,
    access_token_enc  TEXT         NOT NULL,
    -- Nulos quando o app foi criado sem expiração de token.
    access_expires_at TIMESTAMPTZ,
    refresh_token_enc TEXT,
    created_at        TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at        TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- Tentativas de conexão em andamento (state de uso único + PKCE).
CREATE TABLE github_oauth_states (
    state_hash        VARCHAR(64) PRIMARY KEY,
    user_id           UUID        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    code_verifier_enc TEXT        NOT NULL,
    expires_at        TIMESTAMPTZ NOT NULL
);

CREATE INDEX ix_github_oauth_states_expires ON github_oauth_states (expires_at);
