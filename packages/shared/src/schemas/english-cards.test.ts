import { describe, expect, it } from 'vitest';
import {
  addDaysToKey,
  cardStatus,
  englishCardInputSchema,
  scheduleCard,
  type ReviewGrade,
} from './english-cards';

const card = (over: Partial<Parameters<typeof scheduleCard>[0]> = {}) => ({
  ease: 2.5,
  intervalDays: 0,
  reps: 0,
  lapses: 0,
  ...over,
});

const DAY = '2026-12-15';

/** Aplica uma sequência de notas, cada uma no dia em que o cartão vencia. */
function run(grades: ReviewGrade[], start = card(), date = DAY) {
  let state = { ...start, dueOn: date };
  const steps = [];
  for (const grade of grades) {
    state = { ...state, ...scheduleCard(state, grade, state.dueOn) };
    steps.push(state);
  }
  return steps;
}

describe('scheduleCard: de novo', () => {
  it('zera o progresso, soma uma falha, baixa a facilidade e volta hoje', () => {
    expect(scheduleCard(card({ ease: 2.5, intervalDays: 30, reps: 5, lapses: 1 }), 'again', DAY)).toEqual({
      ease: 2.3,
      intervalDays: 0,
      reps: 0,
      lapses: 2,
      dueOn: DAY,
    });
  });

  it('não deixa a facilidade passar de 1.30 para baixo', () => {
    expect(scheduleCard(card({ ease: 1.35, reps: 3, intervalDays: 9 }), 'again', DAY).ease).toBe(1.3);
    expect(scheduleCard(card({ ease: 1.3, reps: 3, intervalDays: 9 }), 'again', DAY).ease).toBe(1.3);
  });
});

describe('scheduleCard: difícil', () => {
  it('cartão novo vai para 1 dia e perde 0.15 de facilidade', () => {
    expect(scheduleCard(card(), 'hard', DAY)).toEqual({
      ease: 2.35,
      intervalDays: 1,
      reps: 1,
      lapses: 0,
      dueOn: '2026-12-16',
    });
  });

  it('cresce 20% (arredondando) sobre o intervalo atual, com mínimo de 1 dia', () => {
    const at = (intervalDays: number) =>
      scheduleCard(card({ intervalDays, reps: 2 }), 'hard', DAY).intervalDays;
    expect(at(1)).toBe(1); // 1.2 -> 1
    expect(at(3)).toBe(4); // 3.6 -> 4
    expect(at(10)).toBe(12);
    expect(at(25)).toBe(30);
  });

  it('respeita o mínimo de 1.30 e conta mais uma repetição', () => {
    const next = scheduleCard(card({ ease: 1.4, intervalDays: 5, reps: 2, lapses: 1 }), 'hard', DAY);
    expect(next).toMatchObject({ ease: 1.3, intervalDays: 6, reps: 3, lapses: 1 });
  });
});

describe('scheduleCard: bom', () => {
  it('primeira vez 1 dia, segunda 3 dias, depois intervalo x facilidade', () => {
    const steps = run(['good', 'good', 'good', 'good', 'good']);
    expect(steps.map((s) => s.intervalDays)).toEqual([1, 3, 8, 20, 50]);
    expect(steps.map((s) => s.reps)).toEqual([1, 2, 3, 4, 5]);
    expect(steps.every((s) => s.ease === 2.5)).toBe(true);
  });

  it('arredonda meio para cima: 3 x 2.50 = 7.5 vira 8 e 5 x 1.30 = 6.5 vira 7', () => {
    expect(scheduleCard(card({ intervalDays: 3, reps: 2 }), 'good', DAY).intervalDays).toBe(8);
    expect(scheduleCard(card({ ease: 1.3, intervalDays: 5, reps: 2 }), 'good', DAY).intervalDays).toBe(7);
  });

  it('marca o dia certo, inclusive na virada de mês e de ano', () => {
    expect(scheduleCard(card({ intervalDays: 3, reps: 1 }), 'good', '2026-12-30').dueOn).toBe('2027-01-02');
    expect(scheduleCard(card({ intervalDays: 8, reps: 2 }), 'good', '2027-02-10').dueOn).toBe('2027-03-02');
  });
});

describe('scheduleCard: fácil', () => {
  it('primeira vez 3 dias, segunda 6, depois intervalo x facilidade x 1.3', () => {
    const steps = run(['easy', 'easy', 'easy', 'easy']);
    expect(steps.map((s) => s.intervalDays)).toEqual([3, 6, 22, 84]);
    expect(steps.map((s) => s.ease)).toEqual([2.65, 2.8, 2.95, 3]);
  });

  it('usa a facilidade de antes da nota e nunca passa de 3.00', () => {
    const next = scheduleCard(card({ ease: 3, intervalDays: 10, reps: 4 }), 'easy', DAY);
    expect(next.ease).toBe(3);
    expect(next.intervalDays).toBe(39); // 10 x 3.00 x 1.3
  });

  it('arredonda meio para cima: 10 x 2.50 x 1.3 = 32.5 vira 33', () => {
    expect(scheduleCard(card({ intervalDays: 10, reps: 3 }), 'easy', DAY).intervalDays).toBe(33);
  });
});

describe('scheduleCard: sequências', () => {
  it('errar depois de dominar recomeça do 1 dia, mas guarda a facilidade menor', () => {
    const steps = run(['good', 'good', 'good', 'good', 'again', 'good', 'good']);
    expect(steps[3]).toMatchObject({ intervalDays: 20, reps: 4 });
    expect(steps[4]).toMatchObject({ intervalDays: 0, reps: 0, lapses: 1, ease: 2.3, dueOn: steps[3]!.dueOn });
    expect(steps[5]).toMatchObject({ intervalDays: 1, reps: 1 });
    expect(steps[6]).toMatchObject({ intervalDays: 3, reps: 2 });
  });

  it('é pura: não muda o cartão recebido', () => {
    const input = card({ intervalDays: 6, reps: 2 });
    const copy = { ...input };
    scheduleCard(input, 'easy', DAY);
    expect(input).toEqual(copy);
  });

  it('devolve a facilidade com 2 casas, sem resto de ponto flutuante', () => {
    const steps = run(['hard', 'hard', 'hard', 'easy', 'easy', 'again']);
    for (const s of steps) expect(s.ease).toBe(Math.round(s.ease * 100) / 100);
  });
});

describe('addDaysToKey', () => {
  it('soma dias de calendário, com ano bissexto', () => {
    expect(addDaysToKey('2028-02-28', 1)).toBe('2028-02-29');
    expect(addDaysToKey('2027-02-28', 1)).toBe('2027-03-01');
    expect(addDaysToKey('2026-12-15', 0)).toBe('2026-12-15');
    expect(addDaysToKey('2026-03-08', 1)).toBe('2026-03-09'); // dia de mudança de horário em outros países
  });
});

describe('cardStatus', () => {
  it('novo (reps 0), dominado (21 dias ou mais) e aprendendo (o resto)', () => {
    expect(cardStatus({ reps: 0, intervalDays: 0 })).toBe('new');
    expect(cardStatus({ reps: 2, intervalDays: 3 })).toBe('learning');
    expect(cardStatus({ reps: 5, intervalDays: 20 })).toBe('learning');
    expect(cardStatus({ reps: 5, intervalDays: 21 })).toBe('mastered');
  });
});

describe('englishCardInputSchema', () => {
  it('aceita só o necessário e preenche o resto', () => {
    const parsed = englishCardInputSchema.parse({ kind: 'word', term: ' bug ', meaning: 'erro' });
    expect(parsed).toEqual({ kind: 'word', term: 'bug', meaning: 'erro', example: '', note: '', tags: [] });
  });

  it('recusa termo vazio, etiquetas repetidas e mais de 8 etiquetas', () => {
    const base = { kind: 'word', term: 'a', meaning: 'b' };
    expect(englishCardInputSchema.safeParse({ ...base, term: '  ' }).success).toBe(false);
    expect(englishCardInputSchema.safeParse({ ...base, tags: ['a', 'a'] }).success).toBe(false);
    expect(
      englishCardInputSchema.safeParse({ ...base, tags: ['1', '2', '3', '4', '5', '6', '7', '8', '9'] }).success,
    ).toBe(false);
  });
});
