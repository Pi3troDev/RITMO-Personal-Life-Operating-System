// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import type { Dream } from '@ritmo/shared';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DreamOfDayCard } from '@/features/day/dream-card';
import { BlobImage } from '@/components/shared/blob-image';
import { DreamsPage } from './dreams-page';
import { InspirationMode, SLIDE_MS } from './inspiration-mode';
import { dreamDateText, photoFilter } from './summary';

const mocks = vi.hoisted(() => ({
  list: {
    data: [] as unknown[] | undefined,
    isPending: false,
    isError: false,
    error: null as unknown,
    refetch: vi.fn(),
  },
  ofDay: null as unknown,
  image: undefined as Blob | undefined,
  save: vi.fn(),
  remove: vi.fn(),
}));

vi.mock('./api', async (original) => ({
  ...(await original<typeof import('./api')>()),
  useDreams: () => mocks.list,
  useDreamOfDay: () => ({ data: mocks.ofDay }),
  useDreamImage: () => ({ data: mocks.image, isPending: false, isError: false }),
  useSaveDream: () => ({ mutate: mocks.save, isPending: false }),
  useDeleteDream: () => ({ mutate: mocks.remove, isPending: false }),
}));
vi.mock('@/features/goals/api', () => ({
  useGoals: () => ({ data: [{ id: 'g1', name: 'Inglês', status: 'active', progress: 60 }] }),
}));

const createObjectURL = vi.fn(() => 'blob:foto');
const revokeObjectURL = vi.fn();

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 14, 12));
  URL.createObjectURL = createObjectURL;
  URL.revokeObjectURL = revokeObjectURL;
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
  mocks.list.data = [];
  mocks.ofDay = null;
  mocks.image = undefined;
});

function dream(title: string, extra: Partial<Dream> = {}): Dream {
  return {
    id: title,
    title,
    why: '',
    targetDate: null,
    goalId: null,
    manualProgress: 0,
    progress: 0,
    achievedAt: null,
    hasImage: false,
    imageVersion: null,
    createdAt: '2026-12-01T12:00:00Z',
    ...extra,
  };
}

function renderPage() {
  render(
    <MemoryRouter>
      <DreamsPage />
    </MemoryRouter>,
  );
  return userEvent.setup();
}

describe('resumo do sonho', () => {
  it('escreve a data em palavras', () => {
    const text = (targetDate: string | null) => dreamDateText({ targetDate, achievedAt: null });
    expect(text(null)).toBeNull();
    expect(text('2026-12-14')).toBe('É hoje');
    expect(text('2026-12-15')).toBe('Falta 1 dia');
    expect(text('2026-12-24')).toBe('Faltam 10 dias');
    expect(text('2026-12-13')).toBe('A data foi ontem');
    expect(dreamDateText({ targetDate: null, achievedAt: '2026-11-12T12:00:00Z' })).toBe(
      'Realizado em 12 nov',
    );
  });

  it('tira o preto e branco conforme o progresso', () => {
    expect(photoFilter(0)).toBe('grayscale(1)');
    expect(photoFilter(40)).toBe('grayscale(0.6)');
    expect(photoFilter(100)).toBe('grayscale(0)');
  });
});

describe('DreamsPage', () => {
  it('convida a criar o primeiro sonho', async () => {
    const user = renderPage();

    await user.click(screen.getByRole('button', { name: 'Criar meu primeiro sonho' }));

    expect(screen.getByRole('dialog', { name: 'Novo sonho' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Modo inspiração' })).not.toBeInTheDocument();
  });

  it('mostra a foto com a cor do progresso, a data e o objetivo ligado', () => {
    mocks.image = new Blob(['x'], { type: 'image/jpeg' });
    mocks.list.data = [
      dream('Japão', {
        hasImage: true,
        progress: 25,
        goalId: 'g1',
        targetDate: '2026-12-24',
        why: 'Cerejeiras',
      }),
    ];
    renderPage();

    const photo = screen.getByRole('img', { name: 'Foto do sonho Japão' });
    expect(photo).toHaveStyle({ filter: 'grayscale(0.75)' });
    expect(photo).toHaveAttribute('src', 'blob:foto');
    expect(screen.getByText('Faltam 10 dias')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Progresso do objetivo Inglês' })).toHaveAttribute(
      'href',
      '/objetivos?objetivo=g1',
    );
    cleanup();
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:foto');
  });

  it('marca como realizado sem perder os campos, e comemora', async () => {
    const original = dream('Mar', {
      why: 'Família',
      manualProgress: 40,
      progress: 40,
      targetDate: '2027-01-01',
    });
    mocks.list.data = [original];
    mocks.save.mockImplementation((_vars, options) =>
      options.onSuccess({
        dream: { ...original, achievedAt: '2026-12-14T12:00:00Z', progress: 100 },
        photoError: null,
      }),
    );
    const user = renderPage();

    await user.click(screen.getByRole('button', { name: 'Marcar Mar como realizado' }));

    expect(mocks.save.mock.calls[0]?.[0]).toEqual({
      id: 'Mar',
      input: {
        title: 'Mar',
        why: 'Família',
        targetDate: '2027-01-01',
        goalId: null,
        manualProgress: 40,
        achieved: true,
      },
    });
    expect(screen.getByRole('dialog', { name: 'Você realizou um sonho!' })).toBeInTheDocument();
  });

  it('cria um sonho ligado a um objetivo, avisando de onde vem o progresso', async () => {
    const user = renderPage();

    await user.click(screen.getByRole('button', { name: 'Criar meu primeiro sonho' }));
    const form = screen.getByRole('dialog');
    await user.click(within(form).getByRole('button', { name: 'Criar sonho' }));
    expect(within(form).getByRole('alert')).toHaveTextContent('Dê um nome ao seu sonho.');

    await user.type(within(form).getByLabelText('Nome do sonho'), 'Intercâmbio');
    await user.selectOptions(within(form).getByLabelText('Ligar a um objetivo (opcional)'), 'g1');
    expect(within(form).getByText(/O progresso vem do objetivo/)).toHaveTextContent('60%');
    expect(within(form).queryByRole('slider')).not.toBeInTheDocument();
    await user.click(within(form).getByRole('button', { name: 'Criar sonho' }));

    expect(mocks.save.mock.calls[0]?.[0]).toMatchObject({
      id: undefined,
      input: { title: 'Intercâmbio', goalId: 'g1', achieved: false },
      photo: undefined,
    });
  });

  it('confere o formato da foto e mostra a prévia', async () => {
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: 'Criar meu primeiro sonho' }));
    const input = screen.getByLabelText('Escolher foto');

    fireEvent.change(input, {
      target: { files: [new File(['x'], 'a.gif', { type: 'image/gif' })] },
    });
    expect(screen.getByRole('alert')).toHaveTextContent('JPEG ou PNG');

    const big = new File(['x'], 'b.png', { type: 'image/png' });
    Object.defineProperty(big, 'size', { value: 8 * 1024 * 1024 + 1 });
    fireEvent.change(input, { target: { files: [big] } });
    expect(screen.getByRole('alert')).toHaveTextContent('8 MB');

    fireEvent.change(input, {
      target: { files: [new File(['x'], 'c.png', { type: 'image/png' })] },
    });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Prévia da foto escolhida' })).toHaveStyle({
      filter: 'grayscale(1)',
    });
  });

  it('só apaga depois de confirmar', async () => {
    mocks.list.data = [dream('Mar')];
    const user = renderPage();

    await user.click(screen.getByRole('button', { name: 'Editar Mar' }));
    await user.click(screen.getByRole('button', { name: 'Excluir' }));
    expect(mocks.remove).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Excluir o sonho e a foto' }));

    expect(mocks.remove).toHaveBeenCalledWith('Mar', expect.anything());
  });

  it('mostra o erro e deixa tentar de novo', async () => {
    mocks.list = { ...mocks.list, data: undefined, isError: true };
    const user = renderPage();

    await user.click(screen.getByRole('button', { name: 'Tentar novamente' }));

    expect(mocks.list.refetch).toHaveBeenCalled();
    mocks.list = { ...mocks.list, data: [], isError: false };
  });
});

describe('modo inspiração', () => {
  const dreams = [dream('Um'), dream('Dois')];
  const wait = () => act(() => vi.advanceTimersByTime(SLIDE_MS));
  const key = (name: string) => fireEvent.keyDown(screen.getByRole('dialog'), { key: name });

  function open(reducedMotion: boolean) {
    vi.useFakeTimers();
    vi.stubGlobal('matchMedia', () => ({
      matches: reducedMotion,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));
    const onClose = vi.fn();
    render(<InspirationMode dreams={dreams} onClose={onClose} />);
    return onClose;
  }

  it('passa sozinho, pausa, obedece às setas e sai com Esc', () => {
    const onClose = open(false);
    expect(screen.getByText('Um')).toBeInTheDocument();

    wait();
    expect(screen.getByText('Dois')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Pausar' }));
    wait();
    expect(screen.getByText('Dois')).toBeInTheDocument();

    key('ArrowRight');
    expect(screen.getByText('Um')).toBeInTheDocument();
    key('ArrowLeft');
    expect(screen.getByText('Dois')).toBeInTheDocument();

    key('Escape');
    expect(onClose).toHaveBeenCalled();
  });

  it('preenche as sobras com a própria foto, sem anunciá-la duas vezes', () => {
    mocks.image = new Blob(['x'], { type: 'image/jpeg' });
    render(<InspirationMode dreams={[dream('Um', { hasImage: true })]} onClose={vi.fn()} />);

    expect(screen.getAllByRole('img', { name: 'Foto do sonho Um' })).toHaveLength(1);
    expect(screen.getByRole('dialog').querySelectorAll('img')).toHaveLength(2);
  });

  it('começa parado para quem prefere menos movimento', () => {
    open(true);

    wait();
    expect(screen.getByText('Um')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Passar sozinho' }));
    wait();
    expect(screen.getByText('Dois')).toBeInTheDocument();
  });
});

describe('Sonho do dia', () => {
  const renderCard = () =>
    render(
      <MemoryRouter>
        <DreamOfDayCard />
      </MemoryRouter>,
    );

  it('some quando não há sonho e aparece quando há', () => {
    const { container } = renderCard();
    expect(container).toBeEmptyDOMElement();
    cleanup();

    mocks.ofDay = dream('Aurora boreal', { progress: 30 });
    renderCard();
    expect(screen.getByRole('heading', { name: 'Sonho do dia' })).toBeInTheDocument();
    expect(screen.getByText('Aurora boreal')).toBeInTheDocument();
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '30');
  });
});

describe('BlobImage', () => {
  it('libera a URL antiga quando o arquivo muda', () => {
    const { rerender, unmount } = render(<BlobImage blob={new Blob(['1'])} alt="foto" />);
    rerender(<BlobImage blob={new Blob(['2'])} alt="foto" />);
    expect(createObjectURL).toHaveBeenCalledTimes(2);
    expect(revokeObjectURL).toHaveBeenCalledTimes(1);
    unmount();
    expect(revokeObjectURL).toHaveBeenCalledTimes(2);
  });
});
