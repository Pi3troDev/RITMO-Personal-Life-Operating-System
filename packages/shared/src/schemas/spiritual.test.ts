/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BIBLE_BOOKS, devotionalInputSchema, fastInputSchema } from './spiritual';

const total = (testament?: 'old' | 'new') =>
  BIBLE_BOOKS.filter((b) => !testament || b.testament === testament).reduce(
    (sum, b) => sum + b.chapters,
    0,
  );

describe('catálogo da Bíblia', () => {
  it('tem os 66 livros e os capítulos de cada testamento', () => {
    expect(BIBLE_BOOKS).toHaveLength(66);
    expect(new Set(BIBLE_BOOKS.map((b) => b.code)).size).toBe(66);
    expect([total('old'), total('new'), total()]).toEqual([929, 260, 1189]);
  });

  it('é igual ao catálogo da API', () => {
    const java = readFileSync(
      new URL(
        '../../../../Api-Ritmo/src/main/java/br/com/pietroalves/dev/ritmo/spiritual/model/BibleBook.java',
        import.meta.url,
      ),
      'utf8',
    );
    const server = [...java.matchAll(/\("(\w{3})", (\d+)\)/g)].map((m) => [m[1], Number(m[2])]);
    expect(server).toEqual(BIBLE_BOOKS.map((b) => [b.code, b.chapters]));
  });
});

describe('entradas', () => {
  it('recusa um jejum que termina antes de começar', () => {
    const fast = {
      type: 'Parcial',
      startedAt: '2026-12-20T12:00:00Z',
      endedAt: '2026-12-20T11:00:00Z',
    };
    expect(fastInputSchema.safeParse(fast).success).toBe(false);
  });

  it('não aceita um devocional vazio', () => {
    expect(devotionalInputSchema.safeParse({ passage: '  ' }).success).toBe(false);
    expect(devotionalInputSchema.safeParse({ passage: 'Salmos 23' }).success).toBe(true);
  });
});
