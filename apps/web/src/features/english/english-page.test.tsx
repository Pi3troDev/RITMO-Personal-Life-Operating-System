// @vitest-environment jsdom
/**
 * A página /ingles inteira contra a API simulada do modo demonstração (MSW): abas, painel, aulas e
 * prática, do clique ao dado que volta do servidor.
 */
import '@testing-library/jest-dom/vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { MemoryRouter } from 'react-router';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { todayKey } from '@/lib/dates';
import { api } from '@/lib/http';
import { resetEnglish } from '@/mocks/english';
import { demoCards, resetCardsDemo } from '@/mocks/english-cards';
import { handlers } from '@/mocks/handlers';
import { EnglishPage } from './english-page';
import { promptOfDay } from './prompts';

// As telas dos cartões são de outra parte do módulo e têm os próprios testes.
vi.mock('./cards/dictation-view', () => ({ DictationView: () => <p>Ditado de teste</p> }));
vi.mock('./cards/review-view', () => ({ ReviewView: () => <p>Sessão de revisão de teste</p> }));
vi.mock('./cards/cards-view', () => ({ CardsView: () => <p>Lista de vocabulário de teste</p> }));

const googleStatus = { configured: true, connected: true, email: 'aluno@exemplo.com' };
const server = setupServer(
  http.get('/api/v1/integrations/google', () => HttpResponse.json(googleStatus)),
  ...handlers,
);

beforeAll(() => {
  localStorage.setItem('ritmo:demo-session', '1');
  server.listen({ onUnhandledFrame: 'error' });
});
beforeEach(() => {
  resetEnglish();
  resetCardsDemo();
});
afterEach(() => {
  cleanup();
  server.resetHandlers();
});
afterAll(() => {
  vi.useRealTimers();
  server.close();
  localStorage.clear();
});

// Relógio fixo (terça, meio-dia, hora local): as aulas de exemplo são às 19h, e sem isso o resultado mudaria
// com a hora e o fuso de quem roda os testes (o CI roda em UTC).
vi.useFakeTimers({ toFake: ['Date'] });
vi.setSystemTime(new Date(2026, 11, 15, 12, 0, 0));

const today = todayKey();

function renderPage(url = '/ingles') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[url]}>
        <EnglishPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('abas', () => {
  it('mostra o painel por padrão e navega pelas abas com links de verdade', async () => {
    renderPage();
    const nav = screen.getByRole('navigation', { name: 'Seções do Inglês' });
    expect(within(nav).getAllByRole('link')).toHaveLength(5);
    expect(within(nav).getByRole('link', { name: /Hoje/ })).toHaveAttribute('aria-current', 'page');
    expect(within(nav).getByRole('link', { name: /Aulas/ })).toHaveAttribute('href', '/ingles?aba=aulas');
    expect(await screen.findByText('Vamos praticar um pouco de inglês?')).toBeInTheDocument();
  });

  it('abre as telas dos cartões nas abas Revisar e Vocabulário', async () => {
    renderPage('/ingles?aba=revisar');
    expect(await screen.findByText('Sessão de revisão de teste')).toBeInTheDocument();
    cleanup();
    renderPage('/ingles?aba=vocabulario');
    expect(await screen.findByText('Lista de vocabulário de teste')).toBeInTheDocument();
  });

  it('uma aba desconhecida cai no painel', async () => {
    renderPage('/ingles?aba=qualquer');
    expect(await screen.findByText('Vamos praticar um pouco de inglês?')).toBeInTheDocument();
  });
});

describe('painel (Hoje)', () => {
  it('mostra o botão de revisar com a contagem de cartões do dia', async () => {
    renderPage();
    const due = demoCards().filter((c) => c.dueOn <= today).length;
    expect(due).toBeGreaterThan(0);
    const link = await screen.findByRole('link', {
      name: `Revisar ${due} ${due === 1 ? 'cartão' : 'cartões'}`,
    });
    expect(link).toHaveAttribute('href', '/ingles?aba=revisar');
  });

  it('mostra a próxima aula com contagem regressiva e o link seguro da sala', async () => {
    renderPage();
    const card = (await screen.findByRole('heading', { name: 'Próxima aula' })).closest('section')!;
    expect(within(card).getByText('Aula de conversação em inglês')).toBeInTheDocument();
    expect(within(card).getByText(/Começa (em|amanhã|agora)|Acontecendo agora/)).toBeInTheDocument();
    const link = within(card).getByRole('link', { name: /Entrar na aula/ });
    expect(link).toHaveAttribute('href', 'https://meet.google.com/abc-defg-hij');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link.getAttribute('rel')).toContain('noopener');
    expect(link.getAttribute('rel')).toContain('noreferrer');
  });

  it('mostra as quatro habilidades, o mapa de 84 dias e a jornada de nível', async () => {
    renderPage();
    const week = (await screen.findByRole('heading', { name: 'Esta semana' })).closest('section')!;
    for (const name of ['Escuta', 'Leitura', 'Fala', 'Escrita']) {
      expect(within(week).getByText(name)).toBeInTheDocument();
    }
    expect(within(week).getAllByRole('progressbar')).toHaveLength(4);

    const map = screen.getByRole('group', { name: 'Mapa dos últimos 84 dias' });
    expect(within(map).getAllByRole('button')).toHaveLength(84);

    const journey = screen.getByRole('heading', { name: /Sua jornada: A2/ }).closest('section')!;
    expect(within(journey).getByText(/faltam \d+ dias/)).toBeInTheDocument();
    expect(within(journey).getByRole('list', { name: 'Níveis de inglês' }).children).toHaveLength(6);
  });

  it('o mapa responde às setas do teclado', async () => {
    const user = userEvent.setup();
    renderPage();
    const map = await screen.findByRole('group', { name: 'Mapa dos últimos 84 dias' });
    const last = within(map).getAllByRole('button').at(-1)!;
    last.focus();
    await user.keyboard('{ArrowLeft}');
    expect(within(map).getAllByRole('button')[84 - 1 - 7]).toHaveFocus();
  });

  it('ensina o que fazer quando ainda não há nada e quando não há cartões', async () => {
    server.use(
      http.get('/api/v1/english/summary', () =>
        HttpResponse.json({
          date: today,
          today: { reviews: 0, minutes: 0 },
          week: {
            start: today,
            minutesBySkill: { listening: 0, reading: 0, speaking: 0, writing: 0 },
            totalMinutes: 0,
            goalMinutes: null,
            classMinutes: 0,
          },
          streak: 0,
          cards: { total: 0, new: 0, learning: 0, mastered: 0, dueToday: 0 },
          days: Array.from({ length: 84 }, (_, i) => ({
            date: new Date(Date.UTC(2026, 8, 23 + i)).toISOString().slice(0, 10),
            minutes: 0,
            reviews: 0,
          })),
        }),
      ),
    );
    renderPage();
    expect(await screen.findByRole('heading', { name: 'Por onde começar' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Criar o primeiro cartão/ })).toHaveAttribute(
      'href',
      '/ingles?aba=vocabulario',
    );
    expect(screen.getByText('Comece uma sequência')).toBeInTheDocument();
    expect(screen.getByText(/Defina uma meta semanal/)).toBeInTheDocument();
  });

  it('mostra erro com botão para tentar de novo', async () => {
    server.use(http.get('/api/v1/english/summary', () => HttpResponse.json({ error: { code: 'X', message: 'Falhou ao carregar.' } }, { status: 500 })));
    renderPage();
    expect(await screen.findByRole('alert')).toHaveTextContent('Falhou ao carregar.');
    expect(screen.getByRole('button', { name: 'Tentar novamente' })).toBeInTheDocument();
  });
});

describe('aulas', () => {
  it('separa as próximas das que faltam registrar', async () => {
    renderPage('/ingles?aba=aulas');
    const pending = (await screen.findByRole('heading', { name: /Para registrar/ })).closest('section')!;
    expect(within(pending).getAllByRole('button', { name: /Registrar a aula/ })).toHaveLength(2);
    const upcoming = screen.getByRole('heading', { name: /Próximas aulas/ }).closest('section')!;
    expect(within(upcoming).getAllByRole('listitem').length).toBeGreaterThanOrEqual(8);
    // O dentista não tem "inglês" no nome: não é aula.
    expect(screen.queryByText('Dentista')).not.toBeInTheDocument();
    const history = screen.getByRole('heading', { name: /Aulas registradas/ }).closest('section')!;
    expect(within(history).getAllByRole('listitem').length).toBeGreaterThan(0);
  });

  it('registra a aula, cria os cartões das palavras novas e tira a aula da lista', async () => {
    const user = userEvent.setup();
    renderPage('/ingles?aba=aulas');
    const pending = (await screen.findByRole('heading', { name: /Para registrar/ })).closest('section')!;
    const historyOf = () =>
      screen.getByRole('heading', { name: /Aulas registradas/ }).closest('section')!;
    const registeredBefore = within(historyOf()).getAllByRole('listitem').length;
    await user.click(within(pending).getAllByRole('button', { name: /Registrar a aula/ })[0]!);

    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByLabelText('Aula')).toHaveValue('Aula de conversação em inglês');
    expect(within(dialog).getByLabelText('Minutos')).toHaveValue(60);
    // O dia de uma aula do calendário não muda: ele identifica o registro.
    expect(within(dialog).getByLabelText('Dia')).toBeDisabled();

    await user.type(within(dialog).getByLabelText('O que aprendi'), 'Past simple e past perfect.');
    await user.click(within(dialog).getByRole('button', { name: 'Nota 5 de 5' }));
    // Uma linha errada trava o envio e diz qual é.
    await user.type(
      within(dialog).getByLabelText(/Palavras novas/),
      'rely on - confiar em\nsem separador',
    );
    await user.click(within(dialog).getByRole('button', { name: 'Registrar' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(/linha 2/);

    await user.clear(within(dialog).getByLabelText(/Palavras novas/));
    await user.type(
      within(dialog).getByLabelText(/Palavras novas/),
      'rely on - confiar em\nlatency - atraso',
    );
    await user.click(within(dialog).getByRole('button', { name: 'Registrar' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await waitFor(() =>
      expect(
        within(screen.getByRole('heading', { name: /Para registrar/ }).closest('section')!).getAllByRole('button', {
          name: /Registrar a aula/,
        }),
      ).toHaveLength(1),
    );
    const terms = demoCards().map((c) => c.term);
    expect(terms).toEqual(expect.arrayContaining(['rely on', 'latency']));
    await waitFor(() =>
      expect(within(historyOf()).getAllByRole('listitem')).toHaveLength(registeredBefore + 1),
    );
  });

  it('registra uma aula avulsa sem evento do calendário', async () => {
    const user = userEvent.setup();
    renderPage('/ingles?aba=aulas');
    await user.click(await screen.findByRole('button', { name: /Aula avulsa/ }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByLabelText('Dia')).toBeEnabled();
    await user.type(within(dialog).getByLabelText('Aula'), 'Conversa com a Ana');
    await user.click(within(dialog).getByRole('button', { name: 'Registrar' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(await screen.findByText('Conversa com a Ana')).toBeInTheDocument();
  });

  it('pede um título e não deixa registrar sem ele', async () => {
    const user = userEvent.setup();
    renderPage('/ingles?aba=aulas');
    await user.click(await screen.findByRole('button', { name: /Aula avulsa/ }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Registrar' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Dê um título à aula');
  });

  it('muda as palavras-chave nas configurações e a lista acompanha', async () => {
    const user = userEvent.setup();
    renderPage('/ingles?aba=aulas');
    await user.click(await screen.findByRole('button', { name: /Configurações/ }));
    const dialog = await screen.findByRole('dialog');
    const words = within(dialog).getByLabelText('Palavras do nome das aulas');
    await user.clear(words);
    await user.type(words, 'dentista');
    await user.click(within(dialog).getByRole('button', { name: 'Salvar' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect((await screen.findAllByText('Dentista')).length).toBeGreaterThan(0);
    // Só as aulas já registradas (histórico) mantêm o nome; a lista de próximas troca de evento.
    const upcoming = screen.getByRole('heading', { name: /Próximas aulas/ }).closest('section')!;
    expect(within(upcoming).queryByText('Aula de conversação em inglês')).not.toBeInTheDocument();
  });

  it('valida as configurações (meta fora do limite)', async () => {
    const user = userEvent.setup();
    renderPage('/ingles?aba=aulas');
    await user.click(await screen.findByRole('button', { name: /Configurações/ }));
    const dialog = await screen.findByRole('dialog');
    const goal = within(dialog).getByLabelText('Meta semanal (minutos)');
    await user.clear(goal);
    await user.type(goal, '5000');
    await user.click(within(dialog).getByRole('button', { name: 'Salvar' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(/3000/);
  });

  it('sem nenhum evento que combine, explica como nomear a aula', async () => {
    await api.put('/english/settings', {
      classKeywords: ['zzz'],
      weeklyGoalMinutes: 150,
      level: 'a2',
      targetLevel: 'b2',
      targetDate: null,
    });
    renderPage('/ingles?aba=aulas');
    expect(await screen.findByText(/Nenhuma aula encontrada/)).toBeInTheDocument();
    expect(screen.getByText(/uma destas palavras: zzz/)).toBeInTheDocument();
  });

  it('com o Google desconectado, ensina a conectar pela Agenda', async () => {
    server.use(
      http.get('/api/v1/integrations/google', () =>
        HttpResponse.json({ configured: true, connected: false, email: null }),
      ),
      http.get('/api/v1/agenda', () => HttpResponse.json([])),
    );
    renderPage('/ingles?aba=aulas');
    expect(await screen.findByText(/Conecte o Google Calendar para ver suas aulas/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ir para a Agenda' })).toHaveAttribute('href', '/agenda');
  });

  it('falha ao ler a agenda: mostra o erro com como tentar de novo', async () => {
    server.use(
      http.get('/api/v1/agenda', () =>
        HttpResponse.json({ error: { code: 'X', message: 'Agenda fora do ar.' } }, { status: 500 }),
      ),
    );
    renderPage('/ingles?aba=aulas');
    expect(await screen.findByRole('alert')).toHaveTextContent('Agenda fora do ar.');
  });
});

describe('prática', () => {
  it('registra minutos por habilidade e lista no dia', async () => {
    const user = userEvent.setup();
    renderPage('/ingles?aba=pratica');
    const form = (await screen.findByRole('heading', { name: 'Registrar prática' })).closest('form')!;

    // Sem escolher a habilidade, avisa.
    await user.click(within(form).getByRole('button', { name: /Registrar/ }));
    expect(await within(form).findByRole('alert')).toHaveTextContent('Escolha a habilidade');

    await user.click(within(form).getByRole('radio', { name: 'Fala' }));
    await user.click(within(form).getByRole('button', { name: '45 min' }));
    expect(within(form).getByLabelText('Minutos')).toHaveValue(45);
    await user.type(within(form).getByLabelText(/Nota/), 'Conversa com um colega');
    await user.click(within(form).getByRole('button', { name: /Registrar/ }));

    const recent = screen.getByRole('heading', { name: /Últimos 14 dias/ }).closest('section')!;
    expect(await within(recent).findByText('Conversa com um colega')).toBeInTheDocument();
    // O formulário limpa para o próximo registro.
    await waitFor(() => expect(within(form).getByLabelText('Minutos')).toHaveValue(null));
  });

  it('corrige e apaga um registro de prática', async () => {
    const user = userEvent.setup();
    renderPage('/ingles?aba=pratica');
    const recent = (await screen.findByRole('heading', { name: /Últimos 14 dias/ })).closest('section')!;
    const edit = (await within(recent).findAllByRole('button', { name: /Editar a prática/ }))[0]!;
    await user.click(edit);
    const dialog = await screen.findByRole('dialog');
    const minutes = within(dialog).getByLabelText('Minutos');
    await user.clear(minutes);
    await user.type(minutes, '0');
    await user.click(within(dialog).getByRole('button', { name: 'Salvar' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('pelo menos 1 minuto');

    await user.click(within(dialog).getByRole('button', { name: 'Excluir' }));
    await user.click(within(dialog).getByRole('button', { name: 'Excluir esta prática' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('mostra o assunto do dia (estável) e o ditado numa seção', async () => {
    renderPage('/ingles?aba=pratica');
    const heading = await screen.findByText('Assunto de hoje');
    expect(heading.parentElement).toHaveTextContent(promptOfDay(today));
    expect(screen.getByRole('heading', { name: 'Ditado' })).toBeInTheDocument();
    expect(await screen.findByText('Ditado de teste')).toBeInTheDocument();
  });

  it('escreve no diário com contador de palavras, salva, edita e apaga', async () => {
    const user = userEvent.setup();
    renderPage('/ingles?aba=pratica');
    const text = await screen.findByLabelText('Seu texto em inglês');
    expect(screen.getByText(/^0 palavras · 0\/4000/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Guardar texto' }));
    // Texto vazio: avisa e não salva.
    expect(await screen.findByRole('alert')).toHaveTextContent('Escreva alguma coisa');

    await user.type(text, 'I study English every day.');
    expect(screen.getByText(/^5 palavras · 26\/4000/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Guardar texto' }));

    // Já existe o texto de hoje: o botão passa a salvar alterações.
    expect(await screen.findByRole('button', { name: 'Salvar alterações' })).toBeInTheDocument();
    const history = screen.getByRole('heading', { name: 'Seus textos' }).parentElement!;
    expect(within(history).getByText('I study English every day.')).toBeInTheDocument();
    expect(within(history).getByText(/· 5 palavras/)).toBeInTheDocument();

    await user.type(await screen.findByLabelText('Seu texto em inglês'), ' Really!');
    await user.click(screen.getByRole('button', { name: 'Salvar alterações' }));
    expect(await within(history).findByText(/I study English every day\. Really!/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Apagar' }));
    await user.click(screen.getByRole('button', { name: 'Apagar de vez?' }));
    await waitFor(() => expect(within(history).queryByText(/Really/)).not.toBeInTheDocument());
    expect(await screen.findByRole('button', { name: 'Guardar texto' })).toBeInTheDocument();
  });

  it('não interpreta o texto do usuário como HTML', async () => {
    const user = userEvent.setup();
    renderPage('/ingles?aba=pratica');
    const text = await screen.findByLabelText('Seu texto em inglês');
    await user.click(text);
    await user.paste('<img src=x onerror=alert(1)> hello');
    await user.click(screen.getByRole('button', { name: 'Guardar texto' }));
    const history = screen.getByRole('heading', { name: 'Seus textos' }).parentElement!;
    expect(await within(history).findByText(/<img src=x onerror=alert\(1\)> hello/)).toBeInTheDocument();
    expect(history.querySelector('img')).toBeNull();
  });
});
