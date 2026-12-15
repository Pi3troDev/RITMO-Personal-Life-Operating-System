// @vitest-environment jsdom
/**
 * Os ganchos de dados contra a API simulada do modo demonstração: confirma que as duas pontas
 * falam o mesmo contrato (o cliente valida as respostas e a simulação recusa campos a mais).
 */
import { DEFAULT_ENGLISH_SETTINGS } from '@ritmo/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, renderHook, waitFor } from '@testing-library/react';
import { setupServer } from 'msw/node';
import type { ReactNode } from 'react';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { todayKey } from '@/lib/dates';
import { api } from '@/lib/http';
import { englishAgendaItems, englishHandlers, resetEnglish } from '@/mocks/english';
import { cardHandlers, demoCards, resetCardsDemo } from '@/mocks/english-cards';
import {
  useCreateCards,
  useDeleteClass,
  useDeleteEntry,
  useDeletePractice,
  useEnglishClasses,
  useEnglishSettings,
  useEnglishSummary,
  useEntries,
  usePractice,
  useSaveClass,
  useSaveEntry,
  useSavePractice,
  useSaveSettings,
} from './api';
import { classDateOf, classEvents, eventMinutes } from './logic';

const server = setupServer(...englishHandlers, ...cardHandlers);

beforeAll(() => {
  localStorage.setItem('ritmo:demo-session', '1');
  server.listen({ onUnhandledFrame: 'error' });
});
beforeEach(() => {
  resetEnglish();
  resetCardsDemo();
});
afterEach(cleanup);
afterAll(() => {
  server.close();
  localStorage.clear();
});

function wrapper() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
}

const today = todayKey();

describe('resumo, configurações e leituras', () => {
  it('devolve o resumo no contrato: 84 dias, semana, sequência e cartões', async () => {
    const { result } = renderHook(() => useEnglishSummary(today), { wrapper: wrapper() });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    const summary = result.current.data!;
    expect(summary.days).toHaveLength(84);
    expect(summary.days.at(-1)?.date).toBe(today);
    expect(summary.streak).toBeGreaterThan(0);
    expect(summary.cards.total).toBe(demoCards().length);
    expect(summary.cards.new + summary.cards.learning + summary.cards.mastered).toBe(summary.cards.total);
    expect(summary.cards.dueToday).toBe(demoCards().filter((c) => c.dueOn <= today).length);
    const week = summary.week;
    expect(week.totalMinutes).toBe(Object.values(week.minutesBySkill).reduce((a, b) => a + b, 0));
    expect(week.goalMinutes).toBe(150);
  });

  it('o resumo conta uma revisão feita agora', async () => {
    const before = renderHook(() => useEnglishSummary(today), { wrapper: wrapper() });
    await waitFor(() => expect(before.result.current.isSuccess).toBe(true));
    const reviewsBefore = before.result.current.data!.today.reviews;

    const card = demoCards().find((c) => c.dueOn <= today)!;
    await api.post(`/english/cards/${card.id}/review`, { date: today, grade: 'good' });

    const after = renderHook(() => useEnglishSummary(today), { wrapper: wrapper() });
    await waitFor(() => expect(after.result.current.isSuccess).toBe(true));
    expect(after.result.current.data!.today.reviews).toBe(reviewsBefore + 1);
    expect(after.result.current.data!.cards.dueToday).toBe(before.result.current.data!.cards.dueToday - 1);
  });

  it('lê e substitui as configurações', async () => {
    const { result } = renderHook(() => ({ read: useEnglishSettings(), save: useSaveSettings() }), {
      wrapper: wrapper(),
    });
    await waitFor(() => expect(result.current.read.isSuccess).toBe(true));
    expect(result.current.read.data!.classKeywords).toContain('english');

    await result.current.save.mutateAsync({
      classKeywords: ['speaking'],
      weeklyGoalMinutes: null,
      level: 'b1',
      targetLevel: 'c1',
      targetDate: '2028-01-01',
    });
    await waitFor(() => expect(result.current.read.data?.level).toBe('b1'));
    expect(result.current.read.data).toMatchObject({ classKeywords: ['speaking'], weeklyGoalMinutes: null });
  });
});

describe('prática', () => {
  it('registra, lista, corrige e apaga', async () => {
    const { result } = renderHook(
      () => ({ list: usePractice(today, today), save: useSavePractice(), remove: useDeletePractice() }),
      { wrapper: wrapper() },
    );
    await waitFor(() => expect(result.current.list.isSuccess).toBe(true));
    const before = result.current.list.data!.length;

    const created = await result.current.save.mutateAsync({
      input: { date: today, skill: 'speaking', minutes: 25, note: 'Conversa' },
    });
    await waitFor(() => expect(result.current.list.data).toHaveLength(before + 1));

    await result.current.save.mutateAsync({
      id: created.id,
      input: { date: today, skill: 'reading', minutes: 40 },
    });
    await waitFor(() =>
      expect(result.current.list.data?.find((p) => p.id === created.id)).toMatchObject({
        skill: 'reading',
        minutes: 40,
        note: '',
      }),
    );

    await result.current.remove.mutateAsync(created.id);
    await waitFor(() => expect(result.current.list.data).toHaveLength(before));
  });

  it('recusa data futura, minutos fora do limite e campo desconhecido', async () => {
    await expect(
      api.post('/english/practice', { date: '2999-01-01', skill: 'speaking', minutes: 10, note: '' }),
    ).rejects.toMatchObject({ status: 400 });
    await expect(
      api.post('/english/practice', { date: today, skill: 'speaking', minutes: 601, note: '' }),
    ).rejects.toMatchObject({ status: 400 });
    await expect(
      api.post('/english/practice', { date: today, skill: 'speaking', minutes: 10, note: '', extra: 1 }),
    ).rejects.toMatchObject({ status: 400 });
    await expect(api.get('/english/practice', { query: { from: today } })).rejects.toMatchObject({
      status: 400,
    });
  });

  it('o resumo soma a prática nova na habilidade certa', async () => {
    const summary = renderHook(() => useEnglishSummary(today), { wrapper: wrapper() });
    await waitFor(() => expect(summary.result.current.isSuccess).toBe(true));
    const before = summary.result.current.data!.week.minutesBySkill.listening;

    const save = renderHook(() => useSavePractice(), { wrapper: wrapper() });
    await save.result.current.mutateAsync({ input: { date: today, skill: 'listening', minutes: 33 } });

    const after = renderHook(() => useEnglishSummary(today), { wrapper: wrapper() });
    await waitFor(() => expect(after.result.current.isSuccess).toBe(true));
    expect(after.result.current.data!.week.minutesBySkill.listening).toBe(before + 33);
  });
});

describe('diário de escrita', () => {
  it('guarda o texto com a contagem de palavras do servidor, corrige e apaga', async () => {
    const { result } = renderHook(
      () => ({ list: useEntries(), save: useSaveEntry(), remove: useDeleteEntry() }),
      { wrapper: wrapper() },
    );
    await waitFor(() => expect(result.current.list.isSuccess).toBe(true));
    const before = result.current.list.data!.length;

    const created = await result.current.save.mutateAsync({
      input: { date: today, prompt: 'What is your favorite season?', text: 'I like summer a lot.' },
    });
    expect(created.wordCount).toBe(5);
    await waitFor(() => expect(result.current.list.data).toHaveLength(before + 1));
    expect(result.current.list.data![0]!.id).toBe(created.id);

    const edited = await result.current.save.mutateAsync({
      id: created.id,
      input: { date: today, prompt: created.prompt, text: 'I like summer.' },
    });
    expect(edited.wordCount).toBe(3);

    await result.current.remove.mutateAsync(created.id);
    await waitFor(() => expect(result.current.list.data).toHaveLength(before));
  });

  it('recusa texto vazio ou grande demais', async () => {
    const base = { date: today, prompt: '' };
    await expect(api.post('/english/entries', { ...base, text: '   ' })).rejects.toMatchObject({ status: 400 });
    await expect(api.post('/english/entries', { ...base, text: 'a'.repeat(4001) })).rejects.toMatchObject({
      status: 400,
    });
  });
});

describe('aulas registradas', () => {
  const lesson = {
    date: today,
    title: 'Conversação',
    minutes: 60,
    eventRef: 'evento-1',
    learned: 'Present perfect',
    mistakes: '',
    nextSteps: '',
    rating: 4,
  };

  it('registra, recusa a mesma aula duas vezes e lista no histórico', async () => {
    const { result } = renderHook(
      () => ({ list: useEnglishClasses(), save: useSaveClass(), remove: useDeleteClass() }),
      { wrapper: wrapper() },
    );
    await waitFor(() => expect(result.current.list.isSuccess).toBe(true));
    const before = result.current.list.data!.length;

    const created = await result.current.save.mutateAsync({ input: lesson });
    expect(created).toMatchObject({ eventRef: 'evento-1', rating: 4 });
    await waitFor(() => expect(result.current.list.data).toHaveLength(before + 1));

    await expect(result.current.save.mutateAsync({ input: lesson })).rejects.toMatchObject({ status: 409 });
    // Sem referência do calendário, aulas avulsas não colidem.
    await result.current.save.mutateAsync({ input: { ...lesson, eventRef: null, rating: null } });
    await result.current.save.mutateAsync({ input: { ...lesson, eventRef: null } });

    await result.current.remove.mutateAsync(created.id);
    await waitFor(() => expect(result.current.list.data).toHaveLength(before + 2));
  });

  it('a agenda de exemplo traz aulas do Google que as palavras padrão encontram', () => {
    const items = englishAgendaItems('2026-12-14', '2026-12-20');
    expect(items.every((i) => i.kind === 'google')).toBe(true);
    const lessons = classEvents(items, DEFAULT_ENGLISH_SETTINGS.classKeywords);
    // Terça (15) e quinta (17); o dentista da quarta não é aula.
    expect(lessons.map((i) => classDateOf(i))).toEqual(['2026-12-15', '2026-12-17']);
    expect(items.some((i) => i.title === 'Dentista')).toBe(true);
    expect(lessons.every((i) => eventMinutes(i) === 60)).toBe(true);
  });
});

describe('cartões criados a partir das aulas', () => {
  it('cria um por palavra e conta as repetidas sem derrubar as outras', async () => {
    const { result } = renderHook(() => useCreateCards(), { wrapper: wrapper() });
    const existing = demoCards()[0]!;

    const outcome = await result.current.mutateAsync([
      { term: 'rely on', meaning: 'confiar em' },
      { term: existing.term.toUpperCase(), meaning: 'repetida' },
      { term: 'latency', meaning: 'atraso' },
    ]);
    expect(outcome).toEqual({ created: 2, duplicates: 1, failed: 0 });
    const created = demoCards().filter((c) => ['rely on', 'latency'].includes(c.term));
    expect(created.map((c) => c.kind).sort()).toEqual(['phrase', 'word']);
  });
});
