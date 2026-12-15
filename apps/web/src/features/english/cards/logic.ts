/**
 * Contas das telas de cartões, sem React: filtros, contagens, "adicionar vários", ditado e tempo
 * gasto. Tudo puro, para testar sem montar tela.
 */
import {
  CARD_LIMITS,
  cardStatus,
  type CardKind,
  type CardStatus,
  type EnglishCard,
  type EnglishCardInput,
} from '@ritmo/shared';

// ---- Textos e datas -----------------------------------------------------------------------------

/** Minúsculas e sem acento: a busca acha "cafe" em "café". */
export function normalizeSearch(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .trim();
}

/** Diferença, em dias de calendário, de `from` até `to` (ambos `YYYY-MM-DD`). */
export function daysBetween(from: string, to: string): number {
  const ms = (key: string) => {
    const [y = 0, m = 1, d = 1] = key.split('-').map(Number);
    return Date.UTC(y, m - 1, d);
  };
  return Math.round((ms(to) - ms(from)) / 86_400_000);
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** "1 dia", "6 dias", "2 meses", "1 ano". Para a prévia dos botões de nota. */
export function intervalLabel(days: number): string {
  if (days <= 0) return 'hoje';
  if (days < 30) return plural(days, 'dia', 'dias');
  if (days < 365) return plural(Math.round(days / 30), 'mês', 'meses');
  return plural(Math.round(days / 365), 'ano', 'anos');
}

/** Quando o cartão volta: "hoje", "amanhã", "em 5 dias", "atrasado há 2 dias". */
export function dueLabel(dueOn: string, today: string): string {
  const diff = daysBetween(today, dueOn);
  if (diff < 0) return `atrasado há ${plural(-diff, 'dia', 'dias')}`;
  if (diff === 0) return 'hoje';
  if (diff === 1) return 'amanhã';
  return `em ${intervalLabel(diff)}`;
}

// ---- Lista de vocabulário -----------------------------------------------------------------------

export interface CardFilters {
  query: string;
  kind: CardKind | '';
  status: CardStatus | '';
  tag: string;
}

export const NO_FILTERS: CardFilters = { query: '', kind: '', status: '', tag: '' };

export function filterCards(cards: EnglishCard[], filters: CardFilters): EnglishCard[] {
  const query = normalizeSearch(filters.query);
  return cards.filter((card) => {
    if (filters.kind && card.kind !== filters.kind) return false;
    if (filters.status && cardStatus(card) !== filters.status) return false;
    if (filters.tag && !card.tags.includes(filters.tag)) return false;
    if (!query) return true;
    return normalizeSearch(`${card.term} ${card.meaning} ${card.example} ${card.tags.join(' ')}`).includes(
      query,
    );
  });
}

export interface CardCounts {
  total: number;
  new: number;
  learning: number;
  mastered: number;
  dueToday: number;
}

export function cardCounts(cards: EnglishCard[], today: string): CardCounts {
  const counts: CardCounts = { total: cards.length, new: 0, learning: 0, mastered: 0, dueToday: 0 };
  for (const card of cards) {
    counts[cardStatus(card)] += 1;
    if (card.dueOn <= today) counts.dueToday += 1;
  }
  return counts;
}

/** Etiquetas em uso, em ordem alfabética. */
export function allTags(cards: EnglishCard[]): string[] {
  return [...new Set(cards.flatMap((c) => c.tags))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
}

/** O primeiro dia em que algum cartão volta depois de hoje (`null` se não há). */
export function nextDueDate(cards: EnglishCard[], today: string): string | null {
  let next: string | null = null;
  for (const card of cards) {
    if (card.dueOn > today && (next === null || card.dueOn < next)) next = card.dueOn;
  }
  return next;
}

// ---- Adicionar vários ----------------------------------------------------------------------------

export type BulkStatus = 'ok' | 'duplicate' | 'invalid' | 'limit';

export interface BulkLine {
  line: number;
  term: string;
  meaning: string;
  status: BulkStatus;
  /** Por que a linha foi ignorada (vazio quando `ok`). */
  reason: string;
}

/** Palavra solta vira "palavra"; o resto vira "expressão" (a pessoa pode trocar no formulário). */
export function guessKind(term: string): CardKind {
  return term.trim().split(/\s+/).length === 1 ? 'word' : 'expression';
}

/** O primeiro " - " (ou travessão) com espaços dos dois lados: "well-known - conhecido" funciona. */
const SEPARATOR = /\s+[-–—]\s+/;

/**
 * Lê a lista colada: `palavra - significado`, uma por linha. Linhas vazias somem. Repetidas (de
 * cartões que já existem ou da própria lista, sem diferenciar maiúsculas) e linhas sem significado
 * ou longas demais são ignoradas, cada uma com o motivo. Passando do limite de cartões, o resto é ignorado.
 */
export function parseBulk(text: string, existingTerms: string[], capacity: number = CARD_LIMITS.cards): BulkLine[] {
  const seen = new Set(existingTerms.map((t) => t.trim().toLowerCase()));
  let free = capacity;
  const lines: BulkLine[] = [];
  text.split(/\r?\n/).forEach((raw, index) => {
    const source = raw.trim();
    if (!source) return;
    const match = SEPARATOR.exec(source);
    const term = match ? source.slice(0, match.index).trim() : source;
    const meaning = match ? source.slice(match.index + match[0].length).trim() : '';
    const line = (status: BulkStatus, reason = ''): BulkLine => ({
      line: index + 1,
      term,
      meaning,
      status,
      reason,
    });
    if (!match || !term || !meaning) {
      lines.push(line('invalid', 'Use o formato palavra - significado.'));
    } else if (term.length > 200 || meaning.length > 500) {
      lines.push(line('invalid', term.length > 200 ? 'Termo com mais de 200 caracteres.' : 'Significado com mais de 500 caracteres.'));
    } else if (seen.has(term.toLowerCase())) {
      lines.push(line('duplicate', 'Já existe.'));
    } else if (free <= 0) {
      lines.push(line('limit', `Passa do limite de ${capacity} cartões.`));
    } else {
      seen.add(term.toLowerCase());
      free -= 1;
      lines.push(line('ok'));
    }
  });
  return lines;
}

export function bulkInputs(lines: BulkLine[], kind: CardKind | 'auto'): EnglishCardInput[] {
  return lines
    .filter((l) => l.status === 'ok')
    .map((l) => ({
      kind: kind === 'auto' ? guessKind(l.term) : kind,
      term: l.term,
      meaning: l.meaning,
      example: '',
      note: '',
      tags: [],
    }));
}

// ---- Ditado ---------------------------------------------------------------------------------------

/** Sem maiúsculas nem pontuação; mantém o apóstrofo de dentro ("don't") e as letras com acento. */
export function normalizeWord(word: string): string {
  return word
    .replace(/[‘’`´]/g, "'")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}']/gu, '')
    .replace(/^'+|'+$/g, '');
}

export interface DictationToken {
  /** Como a palavra foi escrita (com a pontuação). */
  text: string;
  ok: boolean;
}

export interface DictationResult {
  /** A frase certa, palavra por palavra: `ok` quando a pessoa acertou aquela palavra. */
  expected: DictationToken[];
  /** O que a pessoa escreveu: `ok` quando a palavra está na frase, na ordem certa. */
  typed: DictationToken[];
  correct: number;
  total: number;
  perfect: boolean;
}

function tokens(text: string): { text: string; norm: string }[] {
  return text
    .split(/\s+/)
    .map((word) => ({ text: word, norm: normalizeWord(word) }))
    .filter((t) => t.norm !== '');
}

/**
 * Compara a frase com o que foi digitado, ignorando maiúsculas e pontuação. O alinhamento usa a
 * maior sequência de palavras em comum, então uma palavra a mais ou a menos não pinta o resto de vermelho.
 */
export function compareDictation(expected: string, typed: string): DictationResult {
  const a = tokens(expected);
  const b = tokens(typed);
  // Tabela da maior subsequência comum, de trás para frente.
  const table = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      table[i]![j] =
        a[i]!.norm === b[j]!.norm
          ? table[i + 1]![j + 1]! + 1
          : Math.max(table[i + 1]![j]!, table[i]![j + 1]!);
    }
  }
  const expectedOk = new Array<boolean>(a.length).fill(false);
  const typedOk = new Array<boolean>(b.length).fill(false);
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    if (a[i]!.norm === b[j]!.norm) {
      expectedOk[i] = true;
      typedOk[j] = true;
      i++;
      j++;
    } else if (table[i + 1]![j]! >= table[i]![j + 1]!) {
      i++;
    } else {
      j++;
    }
  }
  const correct = expectedOk.filter(Boolean).length;
  return {
    expected: a.map((t, k) => ({ text: t.text, ok: expectedOk[k]! })),
    typed: b.map((t, k) => ({ text: t.text, ok: typedOk[k]! })),
    correct,
    total: a.length,
    perfect: a.length > 0 && correct === a.length && b.length === a.length,
  };
}

export const DICTATION_ROUND = 5;

/** Frases de exemplo dos cartões (3 a 30 palavras), sem repetir, sorteadas. */
export function pickSentences(
  cards: EnglishCard[],
  count = DICTATION_ROUND,
  random: () => number = Math.random,
): { cardId: string; term: string; sentence: string }[] {
  const seen = new Set<string>();
  const pool = cards.flatMap((card) => {
    const sentence = card.example.trim().replace(/\s+/g, ' ');
    const words = tokens(sentence).length;
    const key = sentence.toLowerCase();
    if (words < 3 || words > 30 || seen.has(key)) return [];
    seen.add(key);
    return [{ cardId: card.id, term: card.term, sentence }];
  });
  // Fisher-Yates
  for (let i = pool.length - 1; i > 0; i--) {
    const k = Math.floor(random() * (i + 1));
    [pool[i], pool[k]] = [pool[k]!, pool[i]!];
  }
  return pool.slice(0, count);
}

// ---- Tempo gasto ----------------------------------------------------------------------------------

/** Mais que isso entre dois toques conta como pausa: a pessoa foi buscar água, não estudar. */
export const IDLE_CAP_MS = 120_000;

/** Soma ao tempo ativo o intervalo desde o último toque, no máximo `IDLE_CAP_MS`. */
export function addActive(activeMs: number, lastAt: number, now: number): number {
  return activeMs + Math.min(Math.max(0, now - lastAt), IDLE_CAP_MS);
}

/** Minutos arredondados, de 1 a 600 (o contrato da prática). */
export function toMinutes(ms: number): number {
  return Math.min(600, Math.max(1, Math.round(ms / 60_000)));
}

/** "4 min", "45 s": o resumo da sessão. */
export function durationLabel(ms: number): string {
  const seconds = Math.round(ms / 1000);
  if (seconds < 60) return `${seconds} s`;
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return rest === 0 || minutes >= 10 ? `${minutes} min` : `${minutes} min ${rest} s`;
}

// ---- Etiquetas -------------------------------------------------------------------------------------

/** "java, Spring, java" → ["java", "Spring"]: separa por vírgula e não repete (sem diferenciar maiúsculas). */
export function parseTags(text: string): string[] {
  const seen = new Set<string>();
  const tags: string[] = [];
  for (const part of text.split(',')) {
    const tag = part.trim();
    if (tag && !seen.has(tag.toLowerCase())) {
      seen.add(tag.toLowerCase());
      tags.push(tag);
    }
  }
  return tags;
}
