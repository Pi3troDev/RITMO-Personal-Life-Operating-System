/** As contas do Centro de Inglês, sem React: ficam aqui para serem testadas à parte. */
import {
  ENGLISH_LEVELS,
  englishPracticeInputSchema,
  type AgendaItem,
  type EnglishClass,
  type EnglishEntry,
  type EnglishLevel,
  type EnglishPractice,
  type EnglishSkill,
  type EnglishSummary,
  type EnglishSummaryDay,
} from '@ritmo/shared';
import { addDays, differenceInCalendarDays, format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import {
  formatRelativeDay,
  formatShortDate,
  formatTime,
  fromDateKey,
  toDateKey,
} from '@/lib/dates';
import { formatDuration } from '@/lib/format';

// ---- Texto ------------------------------------------------------------------------------------

/** Minúsculas e sem acento, para comparar "Inglês" com "ingles". */
export function normalizeText(text: string): string {
  return text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();
}

/** Palavras separadas por espaço: a mesma regra do servidor. */
export function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

/** Só devolve links http/https: qualquer outro texto (ou `javascript:`) não vira link. */
export function safeUrl(text: string | null | undefined): string | null {
  if (!text) return null;
  try {
    const url = new URL(text.trim());
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : null;
  } catch {
    return null;
  }
}

// ---- Aulas da agenda --------------------------------------------------------------------------

/** O item do Google tem alguma das palavras no título (sem diferenciar maiúsculas nem acentos)? */
export function matchesKeywords(title: string, keywords: string[]): boolean {
  const text = normalizeText(title);
  return keywords.some((keyword) => {
    const word = normalizeText(keyword);
    return word !== '' && text.includes(word);
  });
}

/** Eventos do Google com horário marcado cujo título combina com as palavras das configurações. */
export function classEvents(items: AgendaItem[], keywords: string[]): AgendaItem[] {
  return items
    .filter(
      (item) =>
        item.kind === 'google' &&
        item.status !== 'cancelled' &&
        !item.allDay &&
        matchesKeywords(item.title, keywords),
    )
    .sort((a, b) => a.start.localeCompare(b.start));
}

/** O que se guarda em `eventRef` (o servidor aceita até 120 caracteres). */
export const eventRefOf = (item: AgendaItem) => item.refId.slice(0, 120);

/** O dia da aula, no fuso de quem usa. */
export const classDateOf = (item: AgendaItem) => toDateKey(new Date(item.start));

/** Duração do evento em minutos, dentro do que o servidor aceita (1 a 300). */
export function eventMinutes(item: AgendaItem): number {
  const minutes = Math.round((Date.parse(item.end) - Date.parse(item.start)) / 60_000);
  return Math.max(1, Math.min(300, Number.isFinite(minutes) ? minutes : 60));
}

/** Esta aula do calendário já tem registro? */
export function isRegistered(item: AgendaItem, classes: EnglishClass[]): boolean {
  const ref = eventRefOf(item);
  const date = classDateOf(item);
  return classes.some((c) => c.eventRef === ref && c.date === date);
}

export interface ClassSplit {
  /** Ainda não terminaram (a que está acontecendo vem primeiro), em ordem de horário. */
  upcoming: AgendaItem[];
  /** Já terminaram e não têm registro, as mais recentes primeiro. */
  toRegister: AgendaItem[];
}

export function splitClasses(events: AgendaItem[], classes: EnglishClass[], now: Date): ClassSplit {
  const time = now.getTime();
  const upcoming = events.filter((item) => Date.parse(item.end) > time);
  const toRegister = events
    .filter((item) => Date.parse(item.end) <= time && !isRegistered(item, classes))
    .sort((a, b) => b.start.localeCompare(a.start));
  return { upcoming, toRegister };
}

/** O período lido da agenda: 30 dias para trás e 30 para a frente (a API aceita até 62). */
export function agendaRange(today: string) {
  const day = fromDateKey(today);
  return { from: toDateKey(addDays(day, -30)), to: toDateKey(addDays(day, 30)) };
}

/** "Começa em 45 min", "Começa em 3 h 10 min", "Começa amanhã", "Começa em 4 dias". */
export function countdownText(start: Date, now: Date): string {
  const minutes = Math.ceil((start.getTime() - now.getTime()) / 60_000);
  if (minutes <= 0) return 'Começa agora';
  if (minutes < 60) return `Começa em ${minutes} min`;
  if (minutes < 24 * 60) {
    const hours = Math.floor(minutes / 60);
    const rest = minutes % 60;
    return rest ? `Começa em ${hours} h ${rest} min` : `Começa em ${hours} h`;
  }
  const days = differenceInCalendarDays(start, now);
  return days <= 1 ? 'Começa amanhã' : `Começa em ${days} dias`;
}

// ---- Palavras novas da aula -------------------------------------------------------------------

export interface NewWord {
  term: string;
  meaning: string;
}

export interface ParsedWords {
  words: NewWord[];
  /** Número (a partir de 1) das linhas que não seguem `palavra - significado`. */
  invalidLines: number[];
}

/** Separador: o primeiro hífen ou travessão cercado de espaços (assim "check-in" não é cortado). */
const WORD_SEPARATOR = /\s+[-–—]\s+/;

/** Uma palavra por linha, no formato `palavra - significado`. Linhas vazias são ignoradas. */
export function parseNewWords(text: string): ParsedWords {
  const words: NewWord[] = [];
  const invalidLines: number[] = [];
  const seen = new Set<string>();

  text.split(/\r?\n/).forEach((raw, index) => {
    const line = raw.trim();
    if (!line) return;
    const match = WORD_SEPARATOR.exec(line);
    const term = match ? line.slice(0, match.index).trim() : '';
    const meaning = match ? line.slice(match.index + match[0].length).trim() : '';
    if (!term || !meaning || term.length > 200 || meaning.length > 500) {
      invalidLines.push(index + 1);
      return;
    }
    const key = normalizeText(term);
    if (seen.has(key)) return;
    seen.add(key);
    words.push({ term, meaning });
  });

  return { words, invalidLines };
}

/** Uma só palavra vira "word"; mais de uma, "phrase". */
export const cardKindOf = (term: string) => (/\s/.test(term.trim()) ? 'phrase' : 'word');

// ---- Resumo, barras e mapa ---------------------------------------------------------------------

/** Quanto da meta semanal uma habilidade ocupa (0 a 100); sem meta, a maior habilidade é 100. */
export function skillBarPercent(minutes: number, goal: number | null, largest: number): number {
  const scale = goal && goal > 0 ? goal : largest;
  if (scale <= 0) return 0;
  return Math.min(100, Math.round((minutes / scale) * 100));
}

/** 0 a 4: minutos de prática (até 30, 60, 120 e acima), e dias só de revisão contam como leve. */
export function activityLevel(day: Pick<EnglishSummaryDay, 'minutes' | 'reviews'>): number {
  const byMinutes =
    day.minutes <= 0 ? 0 : day.minutes <= 30 ? 1 : day.minutes <= 60 ? 2 : day.minutes <= 120 ? 3 : 4;
  const byReviews = day.reviews <= 0 ? 0 : Math.min(4, 1 + Math.floor(day.reviews / 15));
  return Math.max(byMinutes, byReviews);
}

export function hasAnyActivity(summary: EnglishSummary): boolean {
  return (
    summary.streak > 0 ||
    summary.cards.total > 0 ||
    summary.week.totalMinutes > 0 ||
    summary.days.some((d) => d.minutes > 0 || d.reviews > 0)
  );
}

export type LevelStepState = 'done' | 'current' | 'path' | 'beyond';

export interface LevelStep {
  level: EnglishLevel;
  state: LevelStepState;
  isTarget: boolean;
}

/** Os seis níveis em fila: o que já passou, onde está, o caminho até o alvo e o que fica além. */
export function levelSteps(level: EnglishLevel, target: EnglishLevel): LevelStep[] {
  const current = ENGLISH_LEVELS.indexOf(level);
  const goal = ENGLISH_LEVELS.indexOf(target);
  return ENGLISH_LEVELS.map((step, index) => ({
    level: step,
    isTarget: index === goal,
    state:
      index < current ? 'done' : index === current ? 'current' : index <= goal ? 'path' : 'beyond',
  }));
}

export const reachedTarget = (level: EnglishLevel, target: EnglishLevel) =>
  ENGLISH_LEVELS.indexOf(level) >= ENGLISH_LEVELS.indexOf(target);

/** "Até 30 jun 2027 · faltam 198 dias"; passado o prazo, fala do atraso sem bronca. */
export function targetDateText(targetDate: string | null, today: string): string {
  if (!targetDate) return 'Sem data alvo. Defina uma nas configurações das aulas.';
  const when = formatShortDate(fromDateKey(targetDate));
  const days = differenceInCalendarDays(fromDateKey(targetDate), fromDateKey(today));
  if (days === 0) return `Até ${when} · o prazo é hoje`;
  if (days < 0) return `Até ${when} · o prazo passou há ${-days} ${-days === 1 ? 'dia' : 'dias'}`;
  return `Até ${when} · faltam ${days} ${days === 1 ? 'dia' : 'dias'}`;
}

// ---- Prática e diário -------------------------------------------------------------------------

export interface PracticeDay {
  date: string;
  minutes: number;
  items: EnglishPractice[];
}

/** Agrupa por dia (o mais recente primeiro), mantendo a ordem dos registros dentro do dia. */
export function groupPracticeByDay(items: EnglishPractice[]): PracticeDay[] {
  const days = new Map<string, PracticeDay>();
  for (const item of items) {
    const day = days.get(item.date) ?? { date: item.date, minutes: 0, items: [] };
    day.minutes += item.minutes;
    day.items.push(item);
    days.set(item.date, day);
  }
  return [...days.values()].sort((a, b) => b.date.localeCompare(a.date));
}

/** O texto do diário escrito nesta data, se houver. */
export const entryOfDay = (entries: EnglishEntry[], date: string) =>
  entries.find((entry) => entry.date === date);

// ---- Peças que as telas dividem ---------------------------------------------------------------

/** "Hoje, 19:00 às 20:00" */
export function classWhen(item: AgendaItem) {
  const start = new Date(item.start);
  return `${formatRelativeDay(start)}, ${formatTime(start)} às ${formatTime(new Date(item.end))}`;
}

/** "inglês, english" → ["inglês", "english"]: sem vazios e sem repetidos (ignora acento e caixa). */
export function parseKeywords(text: string): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const part of text.split(/[,\n]/)) {
    const word = part.trim();
    const key = normalizeText(word);
    if (!word || seen.has(key)) continue;
    seen.add(key);
    result.push(word);
  }
  return result;
}

/** "12 de dezembro: 25min e 8 revisões", ou que nada foi feito. */
export function describeDay(day: EnglishSummaryDay) {
  const date = format(fromDateKey(day.date), "d 'de' MMMM", { locale: ptBR });
  const parts = [
    day.minutes > 0 ? formatDuration(day.minutes) : null,
    day.reviews > 0 ? `${day.reviews} ${day.reviews === 1 ? 'revisão' : 'revisões'}` : null,
  ].filter(Boolean);
  return `${date}: ${parts.length ? parts.join(' e ') : 'sem prática registrada'}`;
}

/** Minutos prontos para um toque no registro de prática. */
export const QUICK_MINUTES = [10, 15, 20, 30, 45];

/** Confere o formulário de prática e devolve os dados ou a mensagem para mostrar. */
export function checkPractice(fields: {
  date: string;
  skill: EnglishSkill | null;
  minutes: string;
  note: string;
  today: string;
}): { error: string } | { input: ReturnType<typeof englishPracticeInputSchema.parse> } {
  if (!fields.skill) return { error: 'Escolha a habilidade que você praticou.' };
  const parsed = englishPracticeInputSchema.safeParse({
    date: fields.date,
    skill: fields.skill,
    minutes: fields.minutes.trim() ? Number(fields.minutes.replace(',', '.')) : undefined,
    note: fields.note.trim(),
  });
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { error: issue?.path[0] === 'date' ? 'Informe a data.' : (issue?.message ?? 'Dados inválidos.') };
  }
  if (parsed.data.date > fields.today) return { error: 'A data não pode estar no futuro.' };
  return { input: parsed.data };
}
