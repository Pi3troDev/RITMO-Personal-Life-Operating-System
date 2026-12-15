-- Portfólio público: desligado por padrão, um por usuário. Só aparece o que estiver aqui marcado.
CREATE TABLE dev_portfolios (
    user_id      UUID PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
    slug         VARCHAR(40)   NOT NULL UNIQUE,
    enabled      BOOLEAN       NOT NULL DEFAULT FALSE,
    display_name VARCHAR(80)   NOT NULL,
    headline     VARCHAR(120)  NOT NULL DEFAULT '',
    bio          VARCHAR(1000) NOT NULL DEFAULT '',
    github_url   VARCHAR(500)  NOT NULL DEFAULT '',
    linkedin_url VARCHAR(500)  NOT NULL DEFAULT '',
    show_skills  BOOLEAN       NOT NULL DEFAULT FALSE,
    project_ids  VARCHAR(500)  NOT NULL DEFAULT ''
);
