-- Finanças: contas, categorias, lançamentos, orçamento, contas fixas e metas. Tudo informado à mão.
-- Dinheiro é sempre inteiro, em centavos (BIGINT). O saldo não é guardado: sai de consulta.

CREATE TABLE finance_accounts (
    id                    UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id               UUID         NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    name                  VARCHAR(60)  NOT NULL,
    kind                  VARCHAR(16)  NOT NULL CHECK (kind IN ('checking', 'cash', 'reserve', 'investment')),
    initial_balance_cents BIGINT       NOT NULL DEFAULT 0,
    archived              BOOLEAN      NOT NULL DEFAULT false,
    -- Só em investimentos: quanto a pessoa informou que vale, e quando.
    current_value_cents   BIGINT       CHECK (current_value_cents >= 0),
    valued_on             DATE,
    valued_at             TIMESTAMPTZ,
    created_at            TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CHECK ((current_value_cents IS NULL) = (valued_on IS NULL)),
    CHECK ((current_value_cents IS NULL) = (valued_at IS NULL)),
    CHECK (current_value_cents IS NULL OR kind = 'investment')
);

CREATE INDEX ix_finance_accounts_user ON finance_accounts (user_id, created_at);

CREATE TABLE finance_categories (
    id         UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id    UUID        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    name       VARCHAR(60) NOT NULL,
    kind       VARCHAR(8)  NOT NULL CHECK (kind IN ('income', 'expense')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX ux_finance_categories_name ON finance_categories (user_id, kind, lower(name));

CREATE TABLE finance_recurrences (
    id           UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id      UUID         NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    type         VARCHAR(8)   NOT NULL CHECK (type IN ('income', 'expense')),
    description  VARCHAR(120) NOT NULL,
    amount_cents BIGINT       NOT NULL CHECK (amount_cents > 0),
    category_id  UUID         REFERENCES finance_categories (id) ON DELETE SET NULL,
    account_id   UUID         NOT NULL REFERENCES finance_accounts (id),
    day_of_month INTEGER      NOT NULL CHECK (day_of_month BETWEEN 1 AND 31),
    active       BOOLEAN      NOT NULL DEFAULT true,
    -- Dia 1 do mês a partir do qual a conta fixa vale.
    starts_on    DATE         NOT NULL,
    created_at   TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX ix_finance_recurrences_user ON finance_recurrences (user_id, day_of_month);

CREATE TABLE finance_transactions (
    id               UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id          UUID         NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    type             VARCHAR(8)   NOT NULL CHECK (type IN ('income', 'expense', 'transfer')),
    description      VARCHAR(120) NOT NULL,
    amount_cents     BIGINT       NOT NULL CHECK (amount_cents > 0),
    occurred_on      DATE         NOT NULL,
    category_id      UUID         REFERENCES finance_categories (id) ON DELETE SET NULL,
    account_id       UUID         NOT NULL REFERENCES finance_accounts (id),
    to_account_id    UUID         REFERENCES finance_accounts (id),
    note             VARCHAR(500),
    -- Preenchidos quando o lançamento veio de uma conta fixa.
    recurrence_id    UUID         REFERENCES finance_recurrences (id) ON DELETE SET NULL,
    recurrence_month DATE,
    created_at       TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CHECK ((type = 'transfer') = (to_account_id IS NOT NULL)),
    CHECK (to_account_id IS NULL OR to_account_id <> account_id),
    CHECK (type <> 'transfer' OR category_id IS NULL)
);

CREATE INDEX ix_finance_transactions_user ON finance_transactions (user_id, occurred_on);
CREATE INDEX ix_finance_transactions_account ON finance_transactions (account_id);
CREATE INDEX ix_finance_transactions_to_account ON finance_transactions (to_account_id);
-- Uma conta fixa é lançada no máximo uma vez por mês, mesmo com dois cliques ao mesmo tempo.
CREATE UNIQUE INDEX ux_finance_transactions_recurrence
    ON finance_transactions (recurrence_id, recurrence_month);

CREATE TABLE finance_budgets (
    id          UUID   PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID   NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    category_id UUID   NOT NULL REFERENCES finance_categories (id) ON DELETE CASCADE,
    month       DATE   NOT NULL CHECK (EXTRACT(DAY FROM month) = 1),
    limit_cents BIGINT NOT NULL CHECK (limit_cents >= 0),
    UNIQUE (category_id, month)
);

CREATE INDEX ix_finance_budgets_user ON finance_budgets (user_id, month);

CREATE TABLE finance_goals (
    id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id      UUID        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    name         VARCHAR(80) NOT NULL,
    target_cents BIGINT      NOT NULL CHECK (target_cents > 0),
    target_date  DATE,
    -- Com conta ligada, o guardado é o saldo dela; sem conta, o valor informado em saved_cents.
    account_id   UUID        REFERENCES finance_accounts (id) ON DELETE SET NULL,
    saved_cents  BIGINT      NOT NULL DEFAULT 0 CHECK (saved_cents >= 0),
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX ix_finance_goals_user ON finance_goals (user_id, created_at);
-- Uma reserva serve a uma meta só: senão o mesmo dinheiro contaria duas vezes.
CREATE UNIQUE INDEX ux_finance_goals_account ON finance_goals (account_id);

-- Quem já tinha conta antes das Finanças também recebe as categorias padrão.
INSERT INTO finance_categories (user_id, name, kind)
SELECT u.id, c.name, c.kind
FROM users u
CROSS JOIN (VALUES
    ('Alimentação', 'expense'), ('Moradia', 'expense'), ('Transporte', 'expense'), ('Saúde', 'expense'),
    ('Educação', 'expense'), ('Lazer', 'expense'), ('Assinaturas', 'expense'), ('Outros', 'expense'),
    ('Salário', 'income'), ('Renda extra', 'income'), ('Rendimentos', 'income'), ('Outros', 'income')
) AS c (name, kind);
