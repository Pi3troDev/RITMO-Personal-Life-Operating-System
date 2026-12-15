import type { EnglishCard } from '@ritmo/shared';
import { describe, expect, it } from 'vitest';
import {
  addActive,
  allTags,
  bulkInputs,
  cardCounts,
  compareDictation,
  dueLabel,
  durationLabel,
  filterCards,
  guessKind,
  IDLE_CAP_MS,
  intervalLabel,
  NO_FILTERS,
  nextDueDate,
  normalizeSearch,
  normalizeWord,
  parseBulk,
  parseTags,
  pickSentences,
  toMinutes,
} from './logic';

const TODAY = '2026-12-15';

function card(over: Partial<EnglishCard> & Pick<EnglishCard, 'term'>): EnglishCard {
  return {
    id: over.term,
    kind: 'word',
    meaning: 'significado',
    example: '',
    note: '',
    tags: [],
    ease: 2.5,
    intervalDays: 0,
    reps: 0,
    lapses: 0,
    dueOn: TODAY,
    lastReviewedOn: null,
    createdAt: '2026-12-01T12:00:00Z',
    ...over,
  };
}

const CARDS = [
  card({ term: 'deploy', meaning: 'colocar no ar', tags: ['dev'] }),
  card({ term: 'café', kind: 'word', meaning: 'bebida', reps: 2, intervalDays: 3, dueOn: '2026-12-18' }),
  card({ term: 'look into', kind: 'phrasal_verb', meaning: 'investigar', reps: 5, intervalDays: 30, dueOn: '2027-01-14', tags: ['dev', 'trabalho'] }),
];

describe('textos e datas', () => {
  it('a busca ignora maiúsculas e acentos', () => {
    expect(normalizeSearch('  CAFÉ ')).toBe('cafe');
  });

  it('descreve intervalos e vencimentos em português', () => {
    expect(intervalLabel(0)).toBe('hoje');
    expect(intervalLabel(1)).toBe('1 dia');
    expect(intervalLabel(6)).toBe('6 dias');
    expect(intervalLabel(30)).toBe('1 mês');
    expect(intervalLabel(75)).toBe('3 meses');
    expect(intervalLabel(400)).toBe('1 ano');
    expect(dueLabel(TODAY, TODAY)).toBe('hoje');
    expect(dueLabel('2026-12-16', TODAY)).toBe('amanhã');
    expect(dueLabel('2026-12-20', TODAY)).toBe('em 5 dias');
    expect(dueLabel('2026-12-13', TODAY)).toBe('atrasado há 2 dias');
    expect(dueLabel('2026-12-14', TODAY)).toBe('atrasado há 1 dia');
  });

  it('separa as etiquetas por vírgula, sem repetir', () => {
    expect(parseTags(' dev, Git ,dev,, GIT ')).toEqual(['dev', 'Git']);
    expect(parseTags('')).toEqual([]);
  });
});

describe('lista de vocabulário', () => {
  it('filtra por busca (palavra, significado, etiqueta), tipo, situação e etiqueta', () => {
    expect(filterCards(CARDS, { ...NO_FILTERS, query: 'cafe' }).map((c) => c.term)).toEqual(['café']);
    expect(filterCards(CARDS, { ...NO_FILTERS, query: 'investig' }).map((c) => c.term)).toEqual(['look into']);
    expect(filterCards(CARDS, { ...NO_FILTERS, query: 'trabalho' }).map((c) => c.term)).toEqual(['look into']);
    expect(filterCards(CARDS, { ...NO_FILTERS, kind: 'phrasal_verb' })).toHaveLength(1);
    expect(filterCards(CARDS, { ...NO_FILTERS, status: 'new' }).map((c) => c.term)).toEqual(['deploy']);
    expect(filterCards(CARDS, { ...NO_FILTERS, status: 'learning' }).map((c) => c.term)).toEqual(['café']);
    expect(filterCards(CARDS, { ...NO_FILTERS, status: 'mastered' }).map((c) => c.term)).toEqual(['look into']);
    expect(filterCards(CARDS, { ...NO_FILTERS, tag: 'dev' })).toHaveLength(2);
    expect(filterCards(CARDS, { ...NO_FILTERS, tag: 'dev', status: 'mastered' })).toHaveLength(1);
  });

  it('conta por situação e os vencidos de hoje', () => {
    expect(cardCounts(CARDS, TODAY)).toEqual({ total: 3, new: 1, learning: 1, mastered: 1, dueToday: 1 });
  });

  it('lista as etiquetas e acha o próximo dia de revisão', () => {
    expect(allTags(CARDS)).toEqual(['dev', 'trabalho']);
    expect(nextDueDate(CARDS, TODAY)).toBe('2026-12-18');
    expect(nextDueDate([CARDS[0]!], TODAY)).toBeNull();
  });
});

describe('adicionar vários', () => {
  it('lê palavra - significado e ignora o que não serve, com o motivo', () => {
    const lines = parseBulk(
      [
        'deploy - colocar no ar',
        '',
        'Deploy - de novo na lista',
        'look into - investigar',
        'well-known - muito conhecido',
        'sem separador',
        'só ida - ',
        'bug-fix-sem-espacos',
      ].join('\r\n'),
      ['LOOK INTO'],
    );
    expect(lines.map((l) => [l.line, l.term, l.status])).toEqual([
      [1, 'deploy', 'ok'],
      [3, 'Deploy', 'duplicate'],
      [4, 'look into', 'duplicate'],
      [5, 'well-known', 'ok'],
      [6, 'sem separador', 'invalid'],
      [7, 'só ida -', 'invalid'],
      [8, 'bug-fix-sem-espacos', 'invalid'],
    ]);
    expect(lines[3]!.meaning).toBe('muito conhecido');
    expect(lines.every((l) => l.status === 'ok' || l.reason !== '')).toBe(true);
  });

  it('aceita travessão e divide só no primeiro separador', () => {
    const [line] = parseBulk('break down – quebrar - falhar', []);
    expect(line).toMatchObject({ term: 'break down', meaning: 'quebrar - falhar', status: 'ok' });
  });

  it('recusa termo ou significado longo demais e respeita o limite', () => {
    const lines = parseBulk(`${'a'.repeat(201)} - x\nb - ${'y'.repeat(501)}\nc - ok\nd - ok`, [], 1);
    expect(lines.map((l) => l.status)).toEqual(['invalid', 'invalid', 'ok', 'limit']);
  });

  it('monta as entradas só com as linhas novas e adivinha o tipo', () => {
    const lines = parseBulk('deploy - colocar no ar\nlook into - investigar\ndeploy - repetido', []);
    expect(bulkInputs(lines, 'auto').map((i) => [i.term, i.kind])).toEqual([
      ['deploy', 'word'],
      ['look into', 'expression'],
    ]);
    expect(bulkInputs(lines, 'phrase').every((i) => i.kind === 'phrase')).toBe(true);
    expect(guessKind('one')).toBe('word');
  });
});

describe('ditado', () => {
  it('normaliza palavras sem maiúsculas nem pontuação, mantendo o apóstrofo', () => {
    expect(normalizeWord('Hello,')).toBe('hello');
    expect(normalizeWord('“Don’t!”')).toBe("don't");
    expect(normalizeWord("'quoted'")).toBe('quoted');
    expect(normalizeWord('—')).toBe('');
  });

  it('frase igual, com outra caixa e pontuação, é perfeita', () => {
    const result = compareDictation('I look forward to hearing from you.', 'i LOOK forward to hearing from you');
    expect(result).toMatchObject({ correct: 7, total: 7, perfect: true });
    expect(result.expected.every((t) => t.ok)).toBe(true);
  });

  it('marca a palavra errada ou faltando, sem pintar o resto', () => {
    const result = compareDictation('We deploy the new version every Friday.', 'we deploy new version every thursday');
    expect(result.expected.map((t) => [t.text, t.ok])).toEqual([
      ['We', true],
      ['deploy', true],
      ['the', false],
      ['new', true],
      ['version', true],
      ['every', true],
      ['Friday.', false],
    ]);
    expect(result.typed.map((t) => t.ok)).toEqual([true, true, true, true, true, false]);
    expect(result).toMatchObject({ correct: 5, total: 7, perfect: false });
  });

  it('palavra a mais deixa a frase imperfeita, e texto vazio zera tudo', () => {
    const extra = compareDictation('Good job', 'very good job');
    expect(extra.perfect).toBe(false);
    expect(extra.correct).toBe(2);
    expect(extra.typed.map((t) => t.ok)).toEqual([false, true, true]);
    expect(compareDictation('Good job', '')).toMatchObject({ correct: 0, total: 2, perfect: false });
  });

  it('sorteia frases do exemplo (3 a 30 palavras), sem repetir', () => {
    const cards = [
      card({ term: 'a', example: 'Short one.' }),
      card({ term: 'b', example: 'This is a good sentence.' }),
      card({ term: 'c', example: 'this is a good   sentence.' }),
      card({ term: 'd', example: 'Another fine sentence here.' }),
      card({ term: 'e', example: '' }),
      card({ term: 'f', example: 'word '.repeat(31) }),
    ];
    const all = pickSentences(cards, Infinity, () => 0);
    expect(all.map((s) => s.cardId).sort()).toEqual(['b', 'd']);
    expect(pickSentences(cards, 1, () => 0)).toHaveLength(1);
  });
});

describe('tempo gasto', () => {
  it('conta o intervalo entre toques, mas só até a pausa máxima', () => {
    expect(addActive(0, 1000, 31_000)).toBe(30_000);
    expect(addActive(30_000, 31_000, 31_000 + 10 * 60_000)).toBe(30_000 + IDLE_CAP_MS);
    expect(addActive(5, 2000, 1000)).toBe(5);
  });

  it('arredonda os minutos entre 1 e 600 e descreve a duração', () => {
    expect(toMinutes(10_000)).toBe(1);
    expect(toMinutes(150_000)).toBe(3);
    expect(toMinutes(99 * 3_600_000)).toBe(600);
    expect(durationLabel(45_000)).toBe('45 s');
    expect(durationLabel(125_000)).toBe('2 min 5 s');
    expect(durationLabel(600_000)).toBe('10 min');
  });
});
