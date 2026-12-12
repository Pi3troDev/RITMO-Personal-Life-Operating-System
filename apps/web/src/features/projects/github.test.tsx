// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { type GitHubActivity, githubAuthorizeSchema, type Project } from '@ritmo/shared';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GitHubConnect } from './github-connect';
import { GitHubPanel } from './github-panel';

const mocks = vi.hoisted(() => ({
  status: { data: undefined as unknown },
  activity: { data: undefined as unknown, isPending: false, isError: false, isFetching: false, refetch: vi.fn() },
  connect: vi.fn(),
  disconnect: vi.fn(),
}));

vi.mock('./github-api', () => ({
  githubKey: ['integrations', 'github'],
  githubActivityKey: ['github-activity'],
  useGitHubStatus: () => mocks.status,
  useProjectActivity: () => mocks.activity,
  useConnectGitHub: () => ({ mutate: mocks.connect, isPending: false }),
  useDisconnectGitHub: () => ({ mutate: mocks.disconnect, isPending: false }),
}));
vi.mock('@tanstack/react-query', () => ({ useQueryClient: () => ({ invalidateQueries: vi.fn() }) }));

const project = { id: 'p1', repositoryUrl: 'https://github.com/ana/ritmo' } as Project;
const installUrl = 'https://github.com/apps/ritmo/installations/new';

const empty: GitHubActivity = {
  state: 'ok',
  installUrl,
  repository: null,
  commits: null,
  pullRequests: null,
  issues: null,
  runs: null,
};

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

function renderPanel(activity: Partial<GitHubActivity>) {
  mocks.activity.data = { ...empty, ...activity };
  render(<GitHubPanel project={project} />);
}

describe('GitHubPanel', () => {
  it('shows commits, pull requests and the CI result', () => {
    renderPanel({
      repository: { fullName: 'ana/ritmo', url: 'https://github.com/ana/ritmo', privateRepo: true, defaultBranch: 'main' },
      commits: [{ sha: 'abc1234', message: 'feat: algo', author: 'Ana', date: '2026-12-01T10:00:00Z', url: null }],
      pullRequests: [{ number: 7, title: 'Nova tela', author: 'bia', url: null, createdAt: null, draft: true }],
      issues: [],
      runs: [{ name: 'CI', branch: 'main', status: 'completed', conclusion: 'failure', url: null, createdAt: null }],
    });

    expect(screen.getByText('feat: algo')).toBeInTheDocument();
    expect(screen.getByText('#7 · rascunho · bia')).toBeInTheDocument();
    expect(screen.getByText('Nenhuma issue aberta.')).toBeInTheDocument();
    expect(screen.getByText('CI falhou')).toBeInTheDocument();
    expect(screen.getByText('privado')).toBeInTheDocument();
  });

  it('says when a section could not be read', () => {
    renderPanel({});
    expect(screen.getAllByText(/Indisponível/)).toHaveLength(3);
  });

  it('offers to connect when the user has not', async () => {
    renderPanel({ state: 'not_connected' });
    await userEvent.click(screen.getByRole('button', { name: /conectar github/i }));
    expect(mocks.connect).toHaveBeenCalled();
  });

  it('points to the repository selection when there is no access', () => {
    renderPanel({ state: 'no_access' });
    expect(screen.getByRole('link', { name: 'Escolher repositórios' })).toHaveAttribute('href', installUrl);
  });

  it.each([
    ['no_repository', /link do repositório/],
    ['not_configured', /não está configurada/],
    ['unavailable', /não respondeu/],
  ] as const)('explains the state %s', (state, message) => {
    renderPanel({ state });
    expect(screen.getByText(message)).toBeInTheDocument();
  });
});

describe('GitHubConnect', () => {
  const renderButton = () =>
    render(
      <MemoryRouter>
        <GitHubConnect />
      </MemoryRouter>,
    );

  it('is disabled while the server has no GitHub App', () => {
    mocks.status.data = { configured: false, connected: false, login: null, installUrl: null };
    renderButton();
    expect(screen.getByRole('button', { name: /conectar github/i })).toBeDisabled();
  });

  it('lets a connected user pick repositories or disconnect', async () => {
    mocks.status.data = { configured: true, connected: true, login: 'ana', installUrl };
    renderButton();
    expect(screen.getByRole('link', { name: 'Repositórios' })).toHaveAttribute('href', installUrl);
    await userEvent.click(screen.getByRole('button', { name: 'Desconectar do GitHub' }));
    expect(mocks.disconnect).toHaveBeenCalled();
  });
});

describe('authorization address', () => {
  it('only accepts GitHub, so the browser is never sent elsewhere', () => {
    expect(githubAuthorizeSchema.safeParse({ url: 'https://github.com/login/oauth/authorize?x=1' }).success).toBe(true);
    for (const url of ['https://evil.example/login', 'javascript:alert(1)', 'https://github.com.evil.example/']) {
      expect(githubAuthorizeSchema.safeParse({ url }).success).toBe(false);
    }
  });
});
