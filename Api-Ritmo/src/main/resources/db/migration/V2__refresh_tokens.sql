-- V2: tokens de renovação (refresh tokens) da autenticação.
--
-- Segurança:
--   * Guardamos só o HASH (SHA-256) do token. Se o banco vazar, os tokens não servem para nada.
--   * "family_id" agrupa todos os tokens nascidos de um mesmo login. Se um token já usado for
--     apresentado de novo (sinal de roubo), a família inteira é revogada.

CREATE TABLE refresh_tokens (
    id         UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id    UUID        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    family_id  UUID        NOT NULL,
    token_hash VARCHAR(64) NOT NULL UNIQUE,
    expires_at TIMESTAMPTZ NOT NULL,
    used_at    TIMESTAMPTZ,
    revoked_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX ix_refresh_tokens_user   ON refresh_tokens (user_id);
CREATE INDEX ix_refresh_tokens_family ON refresh_tokens (family_id);
