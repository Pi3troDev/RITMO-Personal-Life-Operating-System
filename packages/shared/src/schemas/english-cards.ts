/**
 * Centro de Inglês: cartões de vocabulário e revisão espaçada. Contrato de `/api/v1/english/cards`;
 * o PUT substitui todos os campos editáveis. `scheduleCard` é IDÊNTICO ao cálculo do servidor Java.
 * Este pacote não usa APIs do navegador: só contas com números e textos.
 */
import { z } from 'zod';
import { dateSchema, dateTimeSchema, idSchema } from './common';

export const CARD_LIMITS = { cards: 3000, tags: 8, listMax: 200 } as const;

/** Dias de intervalo a partir dos quais o cartão conta como "dominado". */
export const MASTERED_INTERVAL_DAYS = 21;

// ---- Tipos e situações -------------------------------------------------------------------------

export const CARD_KINDS = ['word', 'phrase', 'phrasal_verb', 'expression'] as const;
export const cardKindSchema = z.enum(CARD_KINDS);
export type CardKind = z.infer<typeof cardKindSchema>;

export const CARD_KIND_LABELS: Record<CardKind, string> = {
  word: 'Palavra',
  phrase: 'Frase',
  phrasal_verb: 'Phrasal verb',
  expression: 'Expressão',
};

/** Situação de estudo: novo (reps 0), dominado (intervalo >= 21 dias) ou aprendendo (o resto). */
export const CARD_STATUSES = ['new', 'learning', 'mastered'] as const;
export type CardStatus = (typeof CARD_STATUSES)[number];

export const CARD_STATUS_LABELS: Record<CardStatus, string> = {
  new: 'Novo',
  learning: 'Aprendendo',
  mastered: 'Dominado',
};

export function cardStatus(card: Pick<EnglishCard, 'reps' | 'intervalDays'>): CardStatus {
  if (card.intervalDays >= MASTERED_INTERVAL_DAYS) return 'mastered';
  return card.reps === 0 ? 'new' : 'learning';
}

// ---- Cartão -------------------------------------------------------------------------------------

export const englishCardSchema = z.object({
  id: idSchema,
  kind: cardKindSchema,
  term: z.string(),
  meaning: z.string(),
  example: z.string(),
  note: z.string(),
  tags: z.array(z.string()),
  /** Facilidade (2 casas decimais): 1.30 a 3.00, padrão 2.50. */
  ease: z.number(),
  /** 0 = novo ou errado hoje. */
  intervalDays: z.number().int().nonnegative(),
  reps: z.number().int().nonnegative(),
  lapses: z.number().int().nonnegative(),
  dueOn: dateSchema,
  lastReviewedOn: dateSchema.nullable(),
  createdAt: dateTimeSchema,
});
export type EnglishCard = z.infer<typeof englishCardSchema>;

export const englishCardInputSchema = z.object({
  kind: cardKindSchema,
  term: z
    .string()
    .trim()
    .min(1, 'Escreva a palavra ou a expressão.')
    .max(200, 'Use até 200 caracteres no termo.'),
  meaning: z
    .string()
    .trim()
    .min(1, 'Escreva o significado.')
    .max(500, 'Use até 500 caracteres no significado.'),
  example: z.string().trim().max(500, 'O exemplo passa de 500 caracteres.').default(''),
  note: z.string().trim().max(500, 'A nota passa de 500 caracteres.').default(''),
  tags: z
    .array(z.string().trim().min(1).max(30, 'Cada etiqueta pode ter até 30 caracteres.'))
    .max(CARD_LIMITS.tags, `Use até ${CARD_LIMITS.tags} etiquetas.`)
    .refine((tags) => new Set(tags).size === tags.length, 'Há etiquetas repetidas.')
    .default([]),
});
export type EnglishCardInput = z.infer<typeof englishCardInputSchema>;

// ---- Revisão ------------------------------------------------------------------------------------

export const REVIEW_GRADES = ['again', 'hard', 'good', 'easy'] as const;
export const reviewGradeSchema = z.enum(REVIEW_GRADES);
export type ReviewGrade = z.infer<typeof reviewGradeSchema>;

export const REVIEW_GRADE_LABELS: Record<ReviewGrade, string> = {
  again: 'De novo',
  hard: 'Difícil',
  good: 'Bom',
  easy: 'Fácil',
};

/** `date` é o dia da revisão: no máximo 1 dia no futuro e 7 no passado (o servidor confere). */
export const englishCardReviewInputSchema = z.object({
  date: dateSchema,
  grade: reviewGradeSchema,
});
export type EnglishCardReviewInput = z.infer<typeof englishCardReviewInputSchema>;

export const DEFAULT_EASE = 2.5;
export const MIN_EASE = 1.3;
export const MAX_EASE = 3.0;

/** O que a revisão muda no cartão. */
export interface CardSchedule {
  ease: number;
  intervalDays: number;
  reps: number;
  lapses: number;
  dueOn: string;
}

type ScheduleInput = Pick<EnglishCard, 'ease' | 'intervalDays' | 'reps' | 'lapses'>;

/**
 * Soma `days` a um dia `YYYY-MM-DD`, sem fuso nem horário de verão (conta em UTC, por dia).
 */
export function addDaysToKey(key: string, days: number): string {
  const [year = 0, month = 1, day = 1] = key.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10);
}

/** Teto do intervalo (100 anos), o mesmo do servidor: só importa em casos absurdos. */
const MAX_INTERVAL_DAYS = 36500;

/**
 * Novo estado do cartão depois de uma revisão em `date` (`YYYY-MM-DD`). Função pura.
 *
 * As contas usam inteiros (ease em centésimos) para o resultado ser exato e igual ao do servidor,
 * sem erro de ponto flutuante nos arredondamentos "meio para cima".
 * - again: reps 0, lapses +1, intervalo 0, ease -0.20 (mínimo 1.30); volta hoje.
 * - hard: intervalo = max(1, round(max(intervalo, 1) * 1.2)); ease -0.15 (mínimo 1.30); reps +1.
 * - good: intervalo = 1 (reps 0), 3 (reps 1) ou round(intervalo * ease); reps +1.
 * - easy: intervalo = 3 (reps 0), 6 (reps 1) ou round(intervalo * ease * 1.3); ease +0.15 (máximo 3.00).
 */
export function scheduleCard(card: ScheduleInput, grade: ReviewGrade, date: string): CardSchedule {
  const ease = Math.round(card.ease * 100); // centésimos
  const min = Math.round(MIN_EASE * 100);
  const max = Math.round(MAX_EASE * 100);
  const { intervalDays, reps, lapses } = card;

  let nextEase = ease;
  let nextInterval: number;
  let nextReps = reps + 1;
  let nextLapses = lapses;

  switch (grade) {
    case 'again':
      nextReps = 0;
      nextLapses = lapses + 1;
      nextInterval = 0;
      nextEase = Math.max(min, ease - 20);
      break;
    case 'hard':
      // round(x * 1.2) meio para cima = floor((x * 12 + 5) / 10)
      nextInterval = Math.max(1, Math.floor((Math.max(intervalDays, 1) * 12 + 5) / 10));
      nextEase = Math.max(min, ease - 15);
      break;
    case 'good':
      // round(x * ease) meio para cima, com ease em centésimos = floor((x * ease100 + 50) / 100)
      nextInterval = reps === 0 ? 1 : reps === 1 ? 3 : Math.floor((intervalDays * ease + 50) / 100);
      break;
    case 'easy':
      // round(x * ease * 1.3) = floor((x * ease100 * 13 + 500) / 1000)
      nextInterval =
        reps === 0 ? 3 : reps === 1 ? 6 : Math.floor((intervalDays * ease * 13 + 500) / 1000);
      nextEase = Math.min(max, ease + 15);
      break;
  }

  return {
    ease: nextEase / 100,
    intervalDays: Math.min(MAX_INTERVAL_DAYS, nextInterval),
    reps: nextReps,
    lapses: nextLapses,
    dueOn: grade === 'again' ? date : addDaysToKey(date, Math.min(MAX_INTERVAL_DAYS, nextInterval)),
  };
}
