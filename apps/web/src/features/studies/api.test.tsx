// @vitest-environment jsdom
/**
 * Os ganchos de dados contra a API simulada do modo demonstração: confirma que as duas pontas
 * falam o mesmo contrato (o cliente valida as respostas e a simulação recusa campos a mais).
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, renderHook, waitFor } from '@testing-library/react';
import { setupServer } from 'msw/node';
import type { ReactNode } from 'react';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { todayKey } from '@/lib/dates';
import { handlers } from '@/mocks/handlers';
import {
  useAddFromCatalog,
  useDeleteTrack,
  useSaveSession,
  useSaveTopic,
  useStudySessions,
  useStudySummary,
  useStudyTopics,
  useStudyTracks,
} from './api';
import { CATALOG } from './catalog';
import { sessionInput, topicInput } from './summary';

const server = setupServer(...handlers);

beforeAll(() => {
  localStorage.setItem('ritmo:demo-session', '1');
  server.listen({ onUnhandledFrame: 'error' });
});
afterEach(cleanup);
afterAll(() => {
  server.close();
  localStorage.clear();
});

function setup() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const today = todayKey();
  return renderHook(
    () => ({
      summary: useStudySummary(today),
      tracks: useStudyTracks(today),
      topics: useStudyTopics(),
      sessions: useStudySessions(today, today),
      add: useAddFromCatalog(),
      saveTopic: useSaveTopic(),
      saveSession: useSaveSession(),
      removeTrack: useDeleteTrack(),
    }),
    { wrapper },
  );
}

describe('Estudos no modo demonstração', () => {
  it('segue o contrato do começo ao fim', async () => {
    const { result } = setup();
    await waitFor(() => expect(result.current.summary.data).toBeDefined());
    await waitFor(() => expect(result.current.tracks.data).toBeDefined());

    const seeded = result.current.summary.data!;
    expect(seeded.days).toHaveLength(84);
    expect(seeded.days.at(-1)!.date).toBe(todayKey());
    expect(seeded.streakDays).toBeGreaterThanOrEqual(10);
    expect(seeded.weeklyTargetMinutes).toBe(420);
    expect(seeded.plannedTopics.every((t) => t.status !== 'done')).toBe(true);
    const before = result.current.tracks.data!.length;

    // O catálogo cria a trilha que falta uma vez só.
    const git = CATALOG.find((area) => area.id === 'git')!;
    await result.current.add.mutateAsync({ area: git, topic: git.topics[0]! });
    await result.current.add.mutateAsync({ area: git, topic: git.topics[1]! });
    await waitFor(() => expect(result.current.tracks.data).toHaveLength(before + 1));
    const track = result.current.tracks.data!.find((t) => t.name === 'Git')!;
    expect(track).toMatchObject({ color: 'amber', topicsTotal: 2, status: 'active' });

    // Uma sessão num tópico planejado passa o tópico para "estudando" e herda a trilha.
    await waitFor(() =>
      expect(result.current.topics.data!.filter((t) => t.trackId === track.id)).toHaveLength(2),
    );
    const topic = result.current.topics.data!.find((t) => t.trackId === track.id)!;
    const session = await result.current.saveSession.mutateAsync({
      input: { topicId: topic.id, date: todayKey(), minutes: 25, title: topic.title },
    });
    expect(session).toMatchObject({ trackId: track.id, notes: '' });
    await waitFor(() =>
      expect(result.current.topics.data!.find((t) => t.id === topic.id)!.status).toBe('studying'),
    );
    await result.current.saveSession.mutateAsync({
      id: session.id,
      input: { ...sessionInput(session), minutes: 30 },
    });

    const done = await result.current.saveTopic.mutateAsync({
      id: topic.id,
      input: topicInput(topic, { status: 'done' }),
    });
    expect(done.completedAt).not.toBeNull();

    // Apagar a trilha mantém o tempo estudado, sem o vínculo.
    await result.current.removeTrack.mutateAsync(track.id);
    await waitFor(() =>
      expect(result.current.sessions.data!.find((s) => s.id === session.id)).toMatchObject({
        trackId: null,
        topicId: null,
        minutes: 30,
      }),
    );
  }, 20_000);

  it('recusa data no futuro', async () => {
    const { result } = setup();

    await expect(
      result.current.saveSession.mutateAsync({
        input: { date: '2999-01-01', minutes: 10, title: 'Amanhã' },
      }),
    ).rejects.toThrow('futuro');
  });
});
