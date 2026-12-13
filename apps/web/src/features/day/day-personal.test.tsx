// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import type { PostIt, Project, Reflection } from '@ritmo/shared';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PostItWall } from './post-it-wall';
import { ProjectsCard } from './projects-card';
import { ReflectionCard } from './reflection-card';

const mocks = vi.hoisted(() => ({
  notes: { data: [] as unknown[] },
  create: vi.fn(),
  update: vi.fn(),
  remove: vi.fn(),
  saveReflection: vi.fn(),
  projects: { data: [] as unknown[] },
  github: { data: undefined as unknown },
  activity: vi.fn(),
}));

vi.mock('./api', () => ({
  usePostIts: () => mocks.notes,
  useCreatePostIt: () => ({ mutate: mocks.create, isPending: false }),
  useUpdatePostIt: () => ({ mutate: mocks.update, isPending: false }),
  useDeletePostIt: () => ({ mutate: mocks.remove }),
  useSaveReflection: () => ({ mutate: mocks.saveReflection, isPending: false }),
}));
vi.mock('@/features/projects/api', () => ({
  useProjects: () => mocks.projects,
  useProjectLogo: () => ({ data: undefined }),
}));
vi.mock('@/features/projects/github-api', () => ({
  useGitHubStatus: () => mocks.github,
  useProjectActivity: mocks.activity,
}));
vi.mock('@/features/areas/api', () => ({ useAreaMap: () => new Map() }));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  mocks.notes.data = [];
  mocks.projects.data = [];
  mocks.github.data = undefined;
});

const note: PostIt = { id: 'n1', content: 'Comprar café', color: 'amber', pinned: false };

describe('PostItWall', () => {
  it('sticks a new note with the chosen color', async () => {
    render(<PostItWall />);
    await userEvent.click(screen.getByRole('button', { name: 'Novo post-it' }));
    await userEvent.type(screen.getByRole('textbox', { name: 'Texto do post-it' }), 'Ligar para a Ana');
    await userEvent.click(screen.getByRole('radio', { name: 'Rosa' }));
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }));

    expect(mocks.create).toHaveBeenCalledWith({ content: 'Ligar para a Ana', color: 'pink' }, expect.anything());
  });

  it('pins, edits and deletes only after confirming', async () => {
    mocks.notes.data = [note];
    render(<PostItWall />);

    await userEvent.click(screen.getByRole('button', { name: 'Fixar post-it' }));
    expect(mocks.update).toHaveBeenLastCalledWith(
      { id: 'n1', content: 'Comprar café', color: 'amber', pinned: true },
      expect.anything(),
    );

    await userEvent.click(screen.getByRole('button', { name: 'Excluir post-it' }));
    expect(mocks.remove).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Confirmar exclusão' }));
    expect(mocks.remove).toHaveBeenCalledWith('n1', expect.anything());
  });

  it('keeps the pin when the text is edited', async () => {
    mocks.notes.data = [{ ...note, pinned: true }];
    render(<PostItWall />);

    await userEvent.click(screen.getByRole('button', { name: 'Editar post-it' }));
    await userEvent.type(screen.getByRole('textbox', { name: 'Texto do post-it' }), ' e pão');
    await userEvent.keyboard('{Control>}{Enter}{/Control}');

    expect(mocks.update).toHaveBeenCalledWith(
      { id: 'n1', pinned: true, content: 'Comprar café e pão', color: 'amber' },
      expect.anything(),
    );
  });
});

describe('ReflectionCard', () => {
  const reflection: Reflection = {
    date: '2026-12-13',
    accomplished: '',
    pending: '',
    learned: 'Flyway',
    improve: '',
    mood: 'good',
    updatedAt: '2026-12-13T10:00:00Z',
  };

  it('records the mood with one click without losing what was written', async () => {
    render(<ReflectionCard date="2026-12-13" reflection={reflection} />);
    expect(screen.getByRole('button', { name: 'Bom' })).toHaveAttribute('aria-pressed', 'true');

    await userEvent.click(screen.getByRole('button', { name: 'Difícil' }));

    expect(mocks.saveReflection).toHaveBeenCalledWith(
      { accomplished: '', pending: '', learned: 'Flyway', improve: '', mood: 'hard' },
      expect.anything(),
    );
  });
});

describe('ProjectsCard', () => {
  const project = (id: string, extra: Partial<Project> = {}) =>
    ({
      id,
      name: `Projeto ${id}`,
      status: 'active',
      areaId: null,
      repositoryUrl: 'https://github.com/ana/ritmo',
      logoUpdatedAt: null,
      openTaskCount: 1,
      doneTaskCount: 3,
      progress: 75,
      ...extra,
    }) as Project;

  const renderCard = () =>
    render(
      <MemoryRouter>
        <ProjectsCard />
      </MemoryRouter>,
    );

  it('shows at most three active projects and does not call GitHub when disconnected', () => {
    mocks.projects.data = [project('a'), project('b', { status: 'paused' }), project('c'), project('d'), project('e')];
    renderCard();

    expect(screen.getAllByRole('progressbar')).toHaveLength(3);
    expect(screen.queryByText('Projeto b')).not.toBeInTheDocument();
    expect(screen.queryByText('Projeto e')).not.toBeInTheDocument();
    expect(mocks.activity).not.toHaveBeenCalled();
  });

  it('brings the last commit and the CI result when GitHub is connected', () => {
    mocks.projects.data = [project('a')];
    mocks.github.data = { connected: true };
    mocks.activity.mockReturnValue({
      data: {
        state: 'ok',
        commits: [{ sha: 'abc', message: 'feat: mural', author: 'Ana', date: '2026-12-12T10:00:00Z', url: null }],
        runs: [{ name: 'CI', branch: 'main', status: 'completed', conclusion: 'success', url: null, createdAt: null }],
      },
    });
    renderCard();

    expect(screen.getByText('mural')).toBeInTheDocument();
    expect(screen.getByText('CI passou')).toBeInTheDocument();
  });
});
