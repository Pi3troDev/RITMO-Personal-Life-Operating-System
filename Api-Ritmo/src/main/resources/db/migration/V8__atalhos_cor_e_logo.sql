-- Cor e logo dos atalhos do Meu Dia.
ALTER TABLE shortcuts
    ADD COLUMN color VARCHAR(10) NOT NULL DEFAULT 'jade'
        CHECK (color IN ('jade', 'violet', 'sky', 'coral', 'amber', 'green', 'pink', 'gray')),
    ADD COLUMN logo_updated_at TIMESTAMPTZ;

-- O arquivo fica à parte para a lista de atalhos não carregar os bytes.
CREATE TABLE shortcut_logos (
    shortcut_id  UUID        PRIMARY KEY REFERENCES shortcuts (id) ON DELETE CASCADE,
    content_type VARCHAR(20) NOT NULL CHECK (content_type IN ('image/png', 'image/jpeg', 'image/webp')),
    data         BYTEA       NOT NULL
);
