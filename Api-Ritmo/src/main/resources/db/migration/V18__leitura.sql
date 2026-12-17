-- Leitura: os livros do usuário, a capa, o que foi lido em cada dia e as citações.
CREATE TABLE books (
    id            UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id       UUID          NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    title         VARCHAR(200)  NOT NULL,
    author        VARCHAR(120)  NOT NULL DEFAULT '',
    category      VARCHAR(40)   NOT NULL DEFAULT '',
    total_pages   INTEGER       NOT NULL CHECK (total_pages BETWEEN 1 AND 20000),
    current_page  INTEGER       NOT NULL DEFAULT 0 CHECK (current_page >= 0),
    status        VARCHAR(16)   NOT NULL CHECK (status IN ('want_to_read', 'reading', 'paused', 'finished')),
    link          VARCHAR(500),
    notes         VARCHAR(4000) NOT NULL DEFAULT '',
    rating        INTEGER       CHECK (rating BETWEEN 1 AND 5),
    started_on    DATE,
    finished_on   DATE,
    -- Nulo = sem capa. Muda a cada troca, para o navegador não mostrar a antiga.
    cover_version UUID,
    created_at    TIMESTAMPTZ   NOT NULL DEFAULT now(),
    CHECK (current_page <= total_pages)
);

CREATE INDEX ix_books_user ON books (user_id, created_at);

-- A capa fica em outra tabela para a estante não carregar os bytes. É sempre um JPEG regravado
-- pelo servidor, sem metadados.
CREATE TABLE book_covers (
    book_id UUID  PRIMARY KEY REFERENCES books (id) ON DELETE CASCADE,
    data    BYTEA NOT NULL
);

-- Uma linha por livro por dia: de que página o dia começou e em qual parou.
CREATE TABLE reading_logs (
    id         UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id    UUID        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    book_id    UUID        NOT NULL REFERENCES books (id) ON DELETE CASCADE,
    read_on    DATE        NOT NULL,
    start_page INTEGER     NOT NULL CHECK (start_page >= 0),
    end_page   INTEGER     NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CHECK (end_page > start_page),
    UNIQUE (book_id, read_on)
);

CREATE INDEX ix_reading_logs_user ON reading_logs (user_id, read_on);

CREATE TABLE book_quotes (
    id         UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
    book_id    UUID          NOT NULL REFERENCES books (id) ON DELETE CASCADE,
    text       VARCHAR(2000) NOT NULL,
    page       INTEGER       CHECK (page > 0),
    comment    VARCHAR(2000) NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ   NOT NULL DEFAULT now()
);

CREATE INDEX ix_book_quotes_book ON book_quotes (book_id, created_at);
