// @vitest-environment jsdom
/**
 * Os ganchos do Dev Space contra a API simulada do modo demonstração: confirma que as duas pontas
 * falam o mesmo contrato (o cliente valida as respostas e a simulação recusa campos a mais).
 */
import { studyTrackSchema } from '@ritmo/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, renderHook, waitFor } from '@testing-library/react';
import { setupServer } from 'msw/node';
import type { ReactNode } from 'react';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { z } from 'zod';
import { todayKey } from '@/lib/dates';
import { api } from '@/lib/http';
import { handlers } from '@/mocks/handlers';
import {
  useBugs,
  useDeleteBug,
  useDeleteIdea,
  useDeleteJob,
  useIdeas,
  useJobs,
  useMarkSkill,
  useSaveBug,
  useSaveIdea,
  useSaveJob,
  useSkills,
  useWantToStudy,
} from './api';
import { ideaInput, jobInput } from './summary';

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
  return renderHook(
    () => ({
      skills: useSkills(),
      mark: useMarkSkill(),
      study: useWantToStudy(),
      bugs: useBugs(),
      saveBug: useSaveBug(),
      removeBug: useDeleteBug(),
      ideas: useIdeas(),
      saveIdea: useSaveIdea(),
      removeIdea: useDeleteIdea(),
      jobs: useJobs(),
      saveJob: useSaveJob(),
      removeJob: useDeleteJob(),
    }),
    { wrapper },
  );
}

describe('Dev Space no modo demonstração', () => {
  it('marca habilidades, sem duplicar item do catálogo', async () => {
    const { result } = setup();
    await waitFor(() => expect(result.current.skills.data).toBeDefined());
    const find = () => result.current.skills.data!.find((s) => s.catalogKey === 'lambda');
    expect(find()).toBeUndefined();

    const input = { catalogKey: 'lambda', area: 'aws', name: 'Lambda' } as const;
    await result.current.mark.mutateAsync({ input: { ...input, status: 'studying' } });
    await waitFor(() => expect(find()?.id).toMatch(/^skill-/));
    expect(find()).toMatchObject({ status: 'studying', knownAt: null });

    await expect(
      result.current.mark.mutateAsync({ input: { ...input, status: 'known' } }),
    ).rejects.toMatchObject({ status: 409 });

    await result.current.mark.mutateAsync({ id: find()!.id, input: { ...input, status: 'known' } });
    await waitFor(() => expect(find()?.knownAt).not.toBeNull());

    await result.current.mark.mutateAsync({ id: find()!.id, input: null });
    await waitFor(() => expect(find()).toBeUndefined());
  });

  it('leva a habilidade aos Estudos uma vez só', async () => {
    const { result } = setup();
    const want = () => result.current.study.mutateAsync({ area: 'aws', name: 'SQS' });
    // Dois toques seguidos entram em fila: uma trilha e um tópico.
    const [first, second] = await Promise.all([want(), want()]);
    expect(first).toEqual({ added: true, track: 'AWS' });
    expect(second).toEqual({ added: false, track: 'AWS' });

    const tracks = await api.get('/studies/tracks', {
      query: { date: todayKey() },
      schema: z.array(studyTrackSchema),
    });
    expect(tracks.filter((t) => t.name === 'AWS')).toMatchObject([{ topicsTotal: 1 }]);
  });

  it('guarda, altera e apaga bugs, ideias e vagas', async () => {
    const { result } = setup();
    await waitFor(() => expect(result.current.bugs.data).toBeDefined());
    await waitFor(() => expect(result.current.ideas.data).toBeDefined());
    await waitFor(() => expect(result.current.jobs.data).toBeDefined());

    const input = {
      title: 'Porta ocupada',
      problem: 'A API não subia.',
      cause: '',
      solution: '',
      code: '  kill 8080',
      language: 'Bash',
      tags: ['terminal'],
      projectId: null,
      solvedOn: null,
    };
    const bug = await result.current.saveBug.mutateAsync({ input });
    expect(bug.code).toBe('  kill 8080');
    await waitFor(() => expect(result.current.bugs.data![0]?.id).toBe(bug.id));
    await expect(
      result.current.saveBug.mutateAsync({ input: { ...input, projectId: 'de-outra-pessoa' } }),
    ).rejects.toMatchObject({ status: 404 });
    await result.current.removeBug.mutateAsync(bug.id);
    await expect(result.current.saveBug.mutateAsync({ id: bug.id, input })).rejects.toMatchObject({
      status: 404,
    });

    const idea = result.current.ideas.data!.find((i) => !i.projectId)!;
    const linked = await result.current.saveIdea.mutateAsync({
      id: idea.id,
      input: ideaInput(idea, { projectId: 'proj-portfolio' }),
    });
    expect(linked.projectId).toBe('proj-portfolio');
    await result.current.removeIdea.mutateAsync(idea.id);

    const job = result.current.jobs.data![0]!;
    const moved = await result.current.saveJob.mutateAsync({
      id: job.id,
      input: jobInput(job, { status: 'offer' }),
    });
    expect(moved).toMatchObject({ status: 'offer', company: job.company, link: job.link });
    await result.current.removeJob.mutateAsync(job.id);
    await waitFor(() => expect(result.current.jobs.data!.some((j) => j.id === job.id)).toBe(false));
  });
});
