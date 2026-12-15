// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import {
  devBugInputSchema,
  devJobInputSchema,
  type DevBug,
  type DevIdea,
  type DevJob,
  type DevSkill,
} from '@ritmo/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SKILL_CATALOG } from './catalog';
import { DevSpacePage } from './devspace-page';
import { filterBugs, parseList, skillMap, skillStats } from './summary';

const mocks = vi.hoisted(() => ({
  skills: [] as unknown[],
  bugs: [] as unknown[],
  ideas: [] as unknown[],
  jobs: [] as unknown[],
  failing: false,
  mark: vi.fn(),
  study: vi.fn(),
  saveSkill: vi.fn(),
  saveBug: vi.fn(),
  saveJob: vi.fn(),
  saveIdea: vi.fn(),
  createProject: vi.fn(),
  refetch: vi.fn(),
}));

vi.mock('./api', () => {
  const list = (data: () => unknown) => () =>
    mocks.failing
      ? { data: undefined, isError: true, error: null, refetch: mocks.refetch }
      : { data: data(), isError: false, refetch: mocks.refetch };
  const idle = (mutate = vi.fn()) => ({ mutate, isPending: false });
  return {
    isPendingId: () => false,
    useSkills: list(() => mocks.skills),
    useBugs: list(() => mocks.bugs),
    useIdeas: list(() => mocks.ideas),
    useJobs: list(() => mocks.jobs),
    useMarkSkill: () => idle(mocks.mark),
    useWantToStudy: () => idle(mocks.study),
    useSaveSkill: () => idle(mocks.saveSkill),
    useDeleteSkill: () => idle(),
    useSaveBug: () => idle(mocks.saveBug),
    useDeleteBug: () => idle(),
    useSaveIdea: () => ({ mutate: vi.fn(), mutateAsync: mocks.saveIdea, isPending: false }),
    useDeleteIdea: () => idle(),
    useSaveJob: () => idle(mocks.saveJob),
    useDeleteJob: () => idle(),
  };
});
vi.mock('@/features/projects/api', () => ({
  useProjects: () => ({ data: [{ id: 'p1', name: 'Portfólio' }] }),
  useCreateProject: () => ({ mutateAsync: mocks.createProject, isPending: false }),
}));
vi.mock('@/features/boards/boards-view', () => ({ BoardsView: () => <p>Área dos quadros</p> }));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  mocks.skills = [];
  mocks.bugs = [];
  mocks.ideas = [];
  mocks.jobs = [];
  mocks.failing = false;
});

const NOW = '2026-12-15T12:00:00Z';

const skill = (extra: Partial<DevSkill>): DevSkill => ({
  id: 's1',
  catalogKey: 'java',
  area: 'backend',
  name: 'Java',
  status: 'known',
  knownAt: NOW,
  createdAt: NOW,
  ...extra,
});

const bug = (title: string, extra: Partial<DevBug> = {}): DevBug => ({
  id: title,
  title,
  problem: 'Algo quebrou',
  cause: '',
  solution: '',
  code: '',
  language: '',
  tags: [],
  projectId: null,
  solvedOn: null,
  createdAt: NOW,
  updatedAt: NOW,
  ...extra,
});

const job = (extra: Partial<DevJob> = {}): DevJob => ({
  id: 'j1',
  company: 'Nuvem',
  role: 'Java júnior',
  link: 'https://example.com/vaga',
  status: 'wishlist',
  appliedOn: null,
  notes: '',
  createdAt: NOW,
  updatedAt: NOW,
  ...extra,
});

const idea: DevIdea = {
  id: 'i1',
  title: 'Leitor de legendas',
  description: '',
  stack: ['Java'],
  projectId: null,
  createdAt: NOW,
};

function open(url = '/dev') {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={[url]}>
        <DevSpacePage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return userEvent.setup();
}

describe('contas do Dev Space', () => {
  it('tem chaves de catálogo únicas e dentro do contrato', () => {
    const skills = Object.values(SKILL_CATALOG).flatMap((groups) => groups.flatMap((g) => g.skills));
    expect(new Set(skills.map((s) => s.key)).size).toBe(skills.length);
    for (const { key, name } of skills) {
      expect(key).toMatch(/^[a-z0-9-]{1,60}$/);
      expect(name.length).toBeLessThanOrEqual(80);
    }
  });

  it('junta o catálogo com o que foi marcado ou criado', () => {
    const groups = skillMap('backend', [
      skill({}),
      skill({ id: 's2', catalogKey: null, name: 'Kotlin', status: 'studying' }),
      skill({ id: 's3', catalogKey: 'saiu-do-catalogo', name: 'Antiga' }),
      skill({ id: 's4', catalogKey: null, area: 'aws', name: 'Glue' }),
    ]);
    const nodes = groups.flatMap((g) => g.nodes);

    expect(nodes.find((n) => n.key === 'java')).toMatchObject({ status: 'known', own: false });
    expect(groups.at(-1)!.nodes.map((n) => n.name)).toEqual(['Kotlin', 'Antiga']);
    expect(skillStats(nodes)).toMatchObject({ known: 2, studying: 1 });
  });

  it('busca bugs sem ligar para acento e separa as etiquetas', () => {
    const bugs = [bug('Autenticação', { tags: ['spring'] }), bug('Layout', { code: 'flex-wrap' })];
    expect(filterBugs(bugs, 'autenticacao', null)).toHaveLength(1);
    expect(filterBugs(bugs, 'FLEX', null).map((b) => b.title)).toEqual(['Layout']);
    expect(filterBugs(bugs, '', 'spring').map((b) => b.title)).toEqual(['Autenticação']);
    expect(parseList(' java, Java ,, spring ')).toEqual(['java', 'spring']);
  });

  it('só aceita link http e etiquetas sem repetir', () => {
    const base = { company: 'A', role: 'B', status: 'applied' };
    expect(devJobInputSchema.safeParse({ ...base, link: 'javascript:alert(1)' }).success).toBe(false);
    expect(devJobInputSchema.safeParse({ ...base, link: 'https://a.com' }).success).toBe(true);
    const tagged = { title: 'a', problem: 'b', tags: ['x', 'x'] };
    expect(devBugInputSchema.safeParse(tagged).success).toBe(false);
  });
});

describe('abas', () => {
  it('abre nas habilidades e segue o endereço', async () => {
    const user = open('/dev?aba=inexistente');
    expect(screen.getByRole('link', { name: /Habilidades/ })).toHaveAttribute(
      'aria-current',
      'page',
    );

    await user.click(screen.getByRole('link', { name: /Quadros/ }));
    expect(await screen.findByText('Área dos quadros')).toBeInTheDocument();
  });

  it('mostra o erro e deixa tentar de novo', async () => {
    mocks.failing = true;
    const user = open('/dev?aba=vagas');
    await user.click(screen.getByRole('button', { name: 'Tentar novamente' }));
    expect(mocks.refetch).toHaveBeenCalled();
  });
});

describe('habilidades', () => {
  it('marca, desmarca e manda para os estudos', async () => {
    mocks.skills = [skill({})];
    const user = open();
    const choose = async (node: string, item: string) => {
      await user.click(screen.getByRole('button', { name: node }));
      await user.click(
        screen.queryByRole('menuitemradio', { name: item }) ??
          screen.getByRole('menuitem', { name: item }),
      );
    };

    await choose('Spring Boot: Não comecei', 'Estudando');
    expect(mocks.mark.mock.calls[0]![0]).toEqual({
      id: undefined,
      input: { catalogKey: 'spring-boot', area: 'backend', name: 'Spring Boot', status: 'studying' },
    });

    await choose('Java: Já sei', 'Não comecei');
    expect(mocks.mark.mock.calls[1]![0]).toEqual({ id: 's1', input: null });

    await choose('SQL: Não comecei', 'Quero estudar');
    expect(mocks.study.mock.calls[0]![0]).toEqual({ area: 'backend', name: 'SQL' });
  });

  it('troca de área e cria uma habilidade própria', async () => {
    const user = open();
    await user.click(screen.getByRole('button', { name: /AWS/ }));
    expect(screen.getByRole('button', { name: 'Lambda: Não comecei' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Habilidade própria' }));
    const dialog = screen.getByRole('dialog');
    await user.type(within(dialog).getByLabelText('Nome'), 'Step Functions');
    await user.click(within(dialog).getByRole('button', { name: 'Salvar' }));

    expect(mocks.saveSkill.mock.calls[0]![0]).toEqual({
      id: undefined,
      input: { catalogKey: null, area: 'aws', name: 'Step Functions', status: 'studying' },
    });
  });
});

describe('diário de bugs', () => {
  it('filtra, abre o detalhe e copia o código', async () => {
    mocks.bugs = [
      bug('Erro de CORS', { tags: ['cors'], code: 'proxy: {}', projectId: 'p1' }),
      bug('Query lenta', { tags: ['sql'] }),
    ];
    const user = open('/dev?aba=bugs');
    const write = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();

    await user.click(screen.getByRole('button', { name: 'sql' }));
    expect(screen.queryByRole('button', { name: 'Abrir Erro de CORS' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'sql' }));
    await user.type(screen.getByRole('searchbox'), 'cors');
    await user.click(screen.getByRole('button', { name: 'Abrir Erro de CORS' }));

    expect(screen.getByRole('link', { name: 'Portfólio' })).toHaveAttribute('href', '/projetos/p1');
    await user.click(screen.getByRole('button', { name: 'Copiar o código' }));
    expect(write).toHaveBeenCalledWith('proxy: {}');
  });

  it('avisa sobre segredos e exige o problema', async () => {
    const user = open('/dev?aba=bugs');
    await user.click(screen.getByRole('button', { name: 'Registrar bug' }));
    const dialog = screen.getByRole('dialog');

    expect(within(dialog).getByText(/Não cole senhas, chaves de acesso/)).toBeInTheDocument();
    await user.type(within(dialog).getByLabelText('Título'), 'x');
    await user.click(within(dialog).getByRole('button', { name: 'Salvar' }));

    expect(within(dialog).getByRole('alert')).toHaveTextContent('Conte qual foi o problema.');
    expect(mocks.saveBug).not.toHaveBeenCalled();
  });
});

describe('ideias', () => {
  it('vira projeto sem criar outro quando o vínculo falha e se tenta de novo', async () => {
    mocks.ideas = [idea];
    mocks.createProject.mockResolvedValue({ id: 'proj-9' });
    mocks.saveIdea.mockRejectedValueOnce(new Error('caiu')).mockResolvedValue({});
    const user = open('/dev?aba=ideias');
    const button = screen.getByRole('button', { name: 'Virar projeto: Leitor de legendas' });

    await user.click(button);
    await user.click(button);

    expect(mocks.createProject).toHaveBeenCalledTimes(1);
    expect(mocks.saveIdea).toHaveBeenLastCalledWith({
      id: 'i1',
      input: { title: idea.title, description: '', stack: ['Java'], projectId: 'proj-9' },
    });
  });
});

describe('vagas', () => {
  it('abre o link em nova aba e muda a situação sem arrastar', async () => {
    mocks.jobs = [job()];
    const user = open('/dev?aba=vagas');
    const link = screen.getByRole('link', { name: /example\.com/ });

    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    await user.selectOptions(screen.getByLabelText('Situação de Java júnior na Nuvem'), 'applied');

    expect(mocks.saveJob.mock.calls[0]![0]).toEqual({
      id: 'j1',
      input: {
        company: 'Nuvem',
        role: 'Java júnior',
        link: 'https://example.com/vaga',
        status: 'applied',
        appliedOn: null,
        notes: '',
      },
    });
  });

  it('não vira link o que não for http', () => {
    mocks.jobs = [job({ link: 'javascript:alert(1)' })];
    open('/dev?aba=vagas');
    expect(screen.queryByRole('link', { name: /nova aba/ })).not.toBeInTheDocument();
  });
});
