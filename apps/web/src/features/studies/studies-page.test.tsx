// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import type { StudySession, StudySummary, StudyTopic, StudyTrack } from '@ritmo/shared';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { StudiesPage } from './studies-page';
import {
  byWeek,
  heatLevel,
  plannedText,
  streakText,
  topicsDoneText,
  weekLeftText,
} from './summary';
import { elapsedMs, formatClock, readTimer, TIMER_KEY } from './timer';

const mocks = vi.hoisted(() => ({
  summary: {} as Record<string, unknown>,
  tracks: [] as unknown[],
  topics: [] as unknown[],
  sessions: [] as unknown[],
  saveTrack: vi.fn(),
  saveTopic: vi.fn(),
  saveSession: vi.fn(),
  removeSession: vi.fn(),
  addFromCatalog: vi.fn(),
  refetch: vi.fn(),
}));

const idle = (mutate = vi.fn()) => ({ mutate, isPending: false });
const loaded = (data: unknown) => ({ data, isPending: false, isError: false, refetch: vi.fn() });

vi.mock('./api', () => ({
  useStudySummary: () => mocks.summary,
  useStudyTracks: () => loaded(mocks.tracks),
  useStudyTopics: () => loaded(mocks.topics),
  useStudySessions: () => loaded(mocks.sessions),
  useSaveTrack: () => idle(mocks.saveTrack),
  useDeleteTrack: () => idle(),
  useSaveTopic: () => idle(mocks.saveTopic),
  useDeleteTopic: () => idle(),
  useSaveSession: () => idle(mocks.saveSession),
  useDeleteSession: () => idle(mocks.removeSession),
  useAddFromCatalog: () => idle(mocks.addFromCatalog),
}));
vi.mock('@/features/goals/api', () => ({ useGoals: () => ({ data: [] }) }));

const NOW = new Date(2026, 11, 14, 12); // segunda-feira
const TODAY = '2026-12-14';

function track(name: string, extra: Partial<StudyTrack> = {}): StudyTrack {
  return {
    id: name,
    name,
    description: null,
    color: 'coral',
    goalId: null,
    weeklyTargetMinutes: null,
    status: 'active',
    minutesTotal: 0,
    minutesThisWeek: 0,
    topicsTotal: 0,
    topicsDone: 0,
    createdAt: '2026-12-01T12:00:00Z',
    ...extra,
  };
}

function topic(title: string, extra: Partial<StudyTopic> = {}): StudyTopic {
  return {
    id: title,
    trackId: 'Java',
    title,
    status: 'planned',
    plannedFor: null,
    link: null,
    completedAt: null,
    createdAt: '2026-12-01T12:00:00Z',
    ...extra,
  };
}

const session: StudySession = {
  id: 's1',
  trackId: 'Java',
  topicId: null,
  date: TODAY,
  minutes: 40,
  title: 'Revisão de coleções',
  notes: '',
  createdAt: '2026-12-14T11:00:00Z',
};

function summary(extra: Partial<StudySummary> = {}) {
  return loaded({
    date: TODAY,
    minutesToday: 0,
    minutesThisWeek: 0,
    weeklyTargetMinutes: 0,
    streakDays: 0,
    days: Array.from({ length: 84 }, (_, i) => {
      const day = new Date(2026, 11, 14 - (83 - i));
      const key = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`;
      return { date: key, minutes: i === 83 ? 40 : 0 };
    }),
    sessionsToday: [],
    plannedTopics: [],
    ...extra,
  });
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(NOW);
  mocks.summary = summary();
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.useRealTimers();
  vi.clearAllMocks();
  mocks.tracks = [];
  mocks.topics = [];
  mocks.sessions = [];
});

function renderPage(path = '/estudos') {
  const view = render(
    <MemoryRouter initialEntries={[path]}>
      <StudiesPage />
    </MemoryRouter>,
  );
  return { ...view, user: userEvent.setup() };
}

describe('StudiesPage: hoje', () => {
  beforeEach(() => {
    const streams = topic('Streams', { plannedFor: '2026-12-13', status: 'studying' });
    mocks.tracks = [track('Java', { weeklyTargetMinutes: 120 })];
    mocks.topics = [streams, topic('Records')];
    mocks.summary = summary({
      minutesToday: 40,
      minutesThisWeek: 40,
      weeklyTargetMinutes: 120,
      streakDays: 3,
      sessionsToday: [session],
      plannedTopics: [streams],
    });
  });

  it('mostra o que foi estudado, o total, a meta e o que está planejado', () => {
    renderPage();

    const done = screen.getByRole('region', { name: /O que já estudei hoje/ });
    expect(within(done).getByText('Revisão de coleções')).toBeInTheDocument();
    expect(screen.getByText('40min de 2h na semana · faltam 1h 20min')).toBeInTheDocument();
    expect(screen.getByText('3 dias seguidos')).toBeInTheDocument();
    const planned = screen.getByRole('region', { name: 'O que planejei estudar' });
    expect(within(planned).getByText('Streams')).toBeInTheDocument();
    expect(within(planned).getByText(/Atrasado desde/)).toBeInTheDocument();
  });

  it('registra uma sessão a partir do tópico planejado', async () => {
    const { user } = renderPage();

    await user.click(screen.getByRole('button', { name: 'Registrar sessão de Streams' }));
    const form = screen.getByRole('dialog');
    expect(within(form).getByLabelText('O que você estudou')).toHaveValue('Streams');
    await user.click(within(form).getByRole('button', { name: '25 min' }));
    await user.click(within(form).getByRole('button', { name: 'Registrar' }));

    expect(mocks.saveSession.mock.calls[0]?.[0]).toEqual({
      id: undefined,
      input: {
        title: 'Streams',
        trackId: 'Java',
        topicId: 'Streams',
        date: TODAY,
        minutes: 25,
        notes: '',
      },
    });
  });

  it('não registra sem título, sem minutos ou com data no futuro', async () => {
    const { user } = renderPage();
    await user.click(screen.getByRole('button', { name: 'Registrar sessão' }));
    const form = screen.getByRole('dialog');
    const send = () => user.click(within(form).getByRole('button', { name: 'Registrar' }));

    await send();
    expect(within(form).getByRole('alert')).toHaveTextContent('Conte o que você estudou');
    await user.type(within(form).getByLabelText('O que você estudou'), 'Git');
    await send();
    expect(within(form).getByRole('alert')).toHaveTextContent('Informe os minutos');
    await user.type(within(form).getByLabelText('Minutos'), '30');
    await user.clear(within(form).getByLabelText('Dia'));
    await user.type(within(form).getByLabelText('Dia'), '2026-12-15');
    await send();
    expect(within(form).getByRole('alert')).toHaveTextContent('futuro');
    expect(mocks.saveSession).not.toHaveBeenCalled();
  });

  it('conclui um tópico enviando todos os campos, e traz outro da fila para hoje', async () => {
    const { user } = renderPage();

    await user.click(screen.getByRole('button', { name: 'Concluir o tópico Streams' }));
    expect(mocks.saveTopic.mock.calls[0]?.[0]).toEqual({
      id: 'Streams',
      input: { title: 'Streams', status: 'done', plannedFor: '2026-12-13', link: null },
    });

    await user.click(screen.getByRole('button', { name: 'Planejar Records para hoje' }));
    expect(mocks.saveTopic.mock.calls[1]?.[0].input).toMatchObject({ plannedFor: TODAY });
  });
});

describe('StudiesPage: cronômetro de foco', () => {
  beforeEach(() => {
    mocks.tracks = [track('Java')];
    mocks.topics = [topic('Streams')];
  });

  it('sobrevive a recarregar a página e vira uma sessão ao finalizar', async () => {
    const first = renderPage();
    await first.user.selectOptions(screen.getByLabelText('O que vai estudar'), 'topic:Streams');
    await first.user.click(screen.getByRole('button', { name: 'Iniciar foco' }));
    // Só ids e números no navegador, nenhum texto.
    expect(Object.keys(JSON.parse(localStorage.getItem(TIMER_KEY)!))).toEqual([
      'startedAt',
      'accumulatedMs',
      'trackId',
      'topicId',
    ]);
    expect(readTimer()).toMatchObject({ topicId: 'Streams', trackId: 'Java' });
    first.unmount();

    vi.setSystemTime(new Date(2026, 11, 14, 12, 25));
    const { user } = renderPage();
    expect(screen.getByRole('img', { name: 'Tempo de foco: 25:00' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Pausar' }));
    vi.setSystemTime(new Date(2026, 11, 14, 13));
    await user.click(screen.getByRole('button', { name: 'Continuar' }));
    await user.click(screen.getByRole('button', { name: 'Finalizar' }));

    const form = screen.getByRole('dialog');
    expect(within(form).getByLabelText('Minutos')).toHaveValue(25);
    expect(within(form).getByLabelText('O que você estudou')).toHaveValue('Streams');
    // Enquanto não salvar, o tempo não se perde.
    expect(readTimer()).not.toBeNull();

    mocks.saveSession.mockImplementation((_vars, options) => options.onSuccess());
    await user.click(within(form).getByRole('button', { name: 'Registrar' }));
    expect(mocks.saveSession.mock.calls[0]?.[0].input).toMatchObject({
      topicId: 'Streams',
      minutes: 25,
    });
    expect(readTimer()).toBeNull();
  });

  it('só descarta o tempo depois do segundo clique', async () => {
    const { user } = renderPage();
    await user.click(screen.getByRole('button', { name: 'Iniciar foco' }));

    await user.click(screen.getByRole('button', { name: 'Descartar' }));
    expect(readTimer()).not.toBeNull();
    await user.click(screen.getByRole('button', { name: 'Descartar o tempo' }));
    expect(readTimer()).toBeNull();
  });

  it('ignora um valor estragado no navegador', () => {
    localStorage.setItem(TIMER_KEY, '{"startedAt":"ontem"');
    renderPage();

    expect(screen.getByRole('button', { name: 'Iniciar foco' })).toBeInTheDocument();
  });
});

describe('StudiesPage: plano', () => {
  beforeEach(() => {
    mocks.tracks = [
      track('Java', {
        weeklyTargetMinutes: 120,
        minutesThisWeek: 60,
        topicsTotal: 2,
        topicsDone: 1,
      }),
      track('SQL', { status: 'paused' }),
    ];
    mocks.topics = [topic('Streams'), topic('Coleções', { status: 'done' })];
  });

  it('mostra a meta, esconde os concluídos e muda a situação de um tópico', async () => {
    const { user } = renderPage('/estudos?visao=plano');

    expect(screen.getByText('1h de 2h na semana')).toBeInTheDocument();
    expect(screen.queryByText('Coleções')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Mostrar concluídos (1)' }));
    expect(screen.getByText('Coleções')).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText('Situação de Streams'), 'studying');
    expect(mocks.saveTopic.mock.calls[0]?.[0]).toEqual({
      id: 'Streams',
      input: { title: 'Streams', status: 'studying', plannedFor: null, link: null },
    });

    await user.type(screen.getByLabelText('Novo tópico em Java'), 'Records{enter}');
    expect(mocks.saveTopic.mock.calls[1]?.[0]).toEqual({
      trackId: 'Java',
      input: { title: 'Records' },
    });
  });

  it('cria uma trilha com a meta digitada em horas', async () => {
    const { user } = renderPage('/estudos?visao=plano');

    await user.click(screen.getByRole('button', { name: 'Nova trilha' }));
    await user.type(screen.getByLabelText('Nome'), 'Inglês');
    await user.type(screen.getByLabelText(/Meta por semana/), '2,5');
    await user.click(screen.getByRole('button', { name: 'Criar trilha' }));

    expect(mocks.saveTrack.mock.calls[0]?.[0].input).toMatchObject({
      name: 'Inglês',
      weeklyTargetMinutes: 150,
      status: 'active',
    });
  });

  it('recusa um link de material que não seja da web', async () => {
    const { user } = renderPage('/estudos?visao=plano');

    await user.click(screen.getByRole('button', { name: 'Editar o tópico Streams' }));
    await user.type(screen.getByLabelText('Link (opcional)'), 'ftp://x.com');
    await user.click(screen.getByRole('button', { name: 'Salvar' }));

    expect(screen.getByRole('alert')).toHaveTextContent('http');
    expect(mocks.saveTopic).not.toHaveBeenCalled();
  });
});

describe('StudiesPage: evolução e o que estudar', () => {
  it('desenha os 84 dias, as 12 semanas e as sessões recentes', () => {
    mocks.tracks = [track('Java')];
    mocks.sessions = [session];
    renderPage('/estudos?visao=evolucao');

    const map = screen.getByRole('group', { name: 'Mapa dos últimos 84 dias' });
    expect(within(map).getAllByRole('button')).toHaveLength(84);
    expect(within(map).getByRole('button', { name: '14 de dezembro: 40min' })).toBeInTheDocument();
    const weeks = screen.getByRole('list', { name: 'Minutos por semana' });
    expect(within(weeks).getAllByRole('listitem')).toHaveLength(12);
    expect(screen.getByText('Revisão de coleções')).toBeInTheDocument();
  });

  it('separa o que é da semana do que é da sequência, com vírgula nas horas', () => {
    mocks.tracks = [track('Java')];
    const days = [{ date: TODAY, minutes: 320 }];
    mocks.summary = summary({ days, streakDays: 2, minutesToday: 0 });
    renderPage('/estudos?visao=evolucao');

    expect(screen.getByText('5,3h')).toBeInTheDocument();
    const card = (label: string) => screen.getByText(label).closest('li')!;
    expect(card('Semana e meta')).toHaveTextContent('Restam 6 dias na semana');
    expect(card('Sequência')).toHaveTextContent('Estude hoje para continuar');
    expect(card('Sequência')).not.toHaveTextContent('semana');
  });

  it('adiciona um assunto do catálogo com um toque e marca o que já está no plano', async () => {
    mocks.tracks = [track('java')];
    mocks.topics = [topic('Streams e expressões lambda', { trackId: 'java' })];
    const { user } = renderPage('/estudos?visao=catalogo');

    expect(
      screen.getByRole('button', { name: 'Streams e expressões lambda já está no plano' }),
    ).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Spring' }));
    await user.click(
      screen.getByRole('button', { name: 'Adicionar Injeção de dependências ao plano' }),
    );

    expect(mocks.addFromCatalog.mock.calls[0]?.[0]).toMatchObject({
      area: { name: 'Spring' },
      topic: { title: 'Injeção de dependências' },
    });
  });
});

describe('StudiesPage: estados', () => {
  it('convida a começar quando não há nada', () => {
    renderPage();

    expect(
      screen.getByRole('heading', { name: 'Comece escolhendo o que estudar' }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Nada planejado para hoje/)).toBeInTheDocument();
  });

  it('mostra que está carregando', () => {
    mocks.summary = { data: undefined, isPending: true, isError: false, refetch: vi.fn() };
    renderPage();

    expect(screen.getByLabelText('Carregando')).toBeInTheDocument();
  });

  it('avisa do erro e deixa tentar de novo', async () => {
    mocks.summary = {
      data: undefined,
      isPending: false,
      isError: true,
      error: new Error('x'),
      refetch: mocks.refetch,
    };
    const { user } = renderPage();

    await user.click(screen.getByRole('button', { name: 'Tentar novamente' }));
    expect(mocks.refetch).toHaveBeenCalled();
  });
});

describe('contas de estudos', () => {
  it('soma por semana de segunda a domingo', () => {
    const days = [
      { date: '2026-12-12', minutes: 10 },
      { date: '2026-12-13', minutes: 5 },
      { date: '2026-12-14', minutes: 20 },
    ];
    expect(byWeek(days)).toEqual([
      { start: '2026-12-07', minutes: 15 },
      { start: '2026-12-14', minutes: 20 },
    ]);
  });

  it('concorda no singular e fala da sequência', () => {
    expect(topicsDoneText(0, 1)).toBe('0 de 1 tópico concluído');
    expect(topicsDoneText(1, 3)).toBe('1 de 3 tópicos concluídos');
    expect(topicsDoneText(0, 0)).toBe('0 de 0 tópicos concluídos');
    expect(weekLeftText(0)).toBe('Último dia da semana');
    expect(weekLeftText(1)).toBe('Resta 1 dia na semana');
    expect(streakText(0, 0)).toBe('Estude hoje para começar');
    expect(streakText(3, 20)).toBe('Hoje já conta');
  });

  it('descreve o planejado, a cor do mapa e o relógio', () => {
    expect(plannedText(null, TODAY)).toBeNull();
    expect(plannedText(TODAY, TODAY)).toBe('Para hoje');
    expect(plannedText('2026-12-20', TODAY)).toBe('Para 20 dez');
    expect([0, 30, 60, 120, 121].map(heatLevel)).toEqual([0, 1, 2, 3, 4]);
    expect(formatClock(5_000)).toBe('00:05');
    expect(formatClock(3_905_000)).toBe('1:05:05');
    const paused = { startedAt: null, accumulatedMs: 1000, trackId: null, topicId: null };
    expect(elapsedMs(paused, 99_999)).toBe(1000);
  });
});
