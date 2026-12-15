// @vitest-environment jsdom
/**
 * As telas de cartões contra a API simulada do modo demonstração: as duas pontas falam o mesmo
 * contrato (o cliente valida as respostas e a simulação recusa campos a mais).
 */
import '@testing-library/jest-dom/vitest';
import { englishCardSchema } from '@ritmo/shared';
import { cleanup, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { z } from 'zod';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { todayKey } from '@/lib/dates';
import { api, ApiError } from '@/lib/http';
import { cardHandlers, demoCardReviewsOn, demoCards, practiceFallbackHandler, resetCardsDemo } from '@/mocks/english-cards';
import { CardsView } from './cards-view';
import { DictationView } from './dictation-view';
import { ReviewView } from './review-view';
import { renderWithClient, stubSpeech } from './test-utils';

const server = setupServer(...cardHandlers, practiceFallbackHandler);

// Pedidos ainda no ar (as notas vão em segundo plano): o teste seguinte só começa com tudo assentado.
let inflight = 0;
server.events.on('request:start', () => void inflight++);
server.events.on('request:end', () => void inflight--);

beforeAll(() => {
  localStorage.setItem('ritmo:demo-session', '1');
  server.listen({ onUnhandledFrame: 'error' });
});
beforeEach(() => resetCardsDemo());
afterEach(async () => {
  cleanup();
  await waitFor(() => expect(inflight).toBe(0));
  server.resetHandlers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
afterAll(() => {
  server.close();
  localStorage.clear();
});

const today = todayKey();
const dueNow = () => demoCards().filter((c) => c.dueOn <= today);

describe('API simulada de cartões', () => {
  const input = { kind: 'word', term: 'latency', meaning: 'atraso' };

  it('cria, recusa termo repetido (sem diferenciar maiúsculas) e campo desconhecido', async () => {
    await api.post('/english/cards', input, { schema: englishCardSchema });
    await expect(api.post('/english/cards', { ...input, term: 'LATENCY' })).rejects.toMatchObject({
      status: 409,
    });
    await expect(api.post('/english/cards', { ...input, term: 'x', extra: 1 })).rejects.toMatchObject({
      status: 400,
    });
    const found = demoCards().find((c) => c.term === 'latency')!;
    expect(found).toMatchObject({ ease: 2.5, intervalDays: 0, reps: 0, lastReviewedOn: null, dueOn: today });
  });

  it('devolve só os vencidos, os mais atrasados primeiro, e todos sem o parâmetro', async () => {
    const schema = z.array(englishCardSchema);
    const due = await api.get('/english/cards', { query: { due: today }, schema });
    expect(due.length).toBeGreaterThan(0);
    expect(due.every((c) => c.dueOn <= today)).toBe(true);
    expect(due.map((c) => c.dueOn)).toEqual([...due.map((c) => c.dueOn)].sort());
    expect(due[0]!.term).toBe('merge');
    const all = await api.get('/english/cards', { schema });
    expect(all).toHaveLength(demoCards().length);
    expect(all.length).toBeGreaterThan(due.length);
    await expect(api.get('/english/cards', { query: { due: 'ontem' } })).rejects.toMatchObject({ status: 400 });
  });

  it('revisão aplica scheduleCard e recusa data fora do prazo', async () => {
    const target = dueNow().find((c) => c.term === 'deploy')!; // reps 2, intervalo 3
    await api.post(`/english/cards/${target.id}/review`, { date: today, grade: 'good' });
    const after = demoCards().find((c) => c.id === target.id)!;
    expect(after).toMatchObject({ reps: 3, intervalDays: 8, lastReviewedOn: today });
    expect(demoCardReviewsOn(today)).toBe(1);

    await expect(
      api.post(`/english/cards/${target.id}/review`, { date: '2020-01-01', grade: 'good' }),
    ).rejects.toBeInstanceOf(ApiError);
    await expect(
      api.post(`/english/cards/${target.id}/review`, { date: today, grade: 'perfect' }),
    ).rejects.toMatchObject({ status: 400 });
    await expect(api.post('/english/cards/nao-existe/review', { date: today, grade: 'good' })).rejects.toMatchObject({
      status: 404,
    });
  });

  it('sem sessão responde 401', async () => {
    localStorage.removeItem('ritmo:demo-session');
    // Ao receber 401, o cliente tenta renovar a sessão antes de desistir.
    server.use(
      http.post('/api/v1/auth/refresh', () =>
        HttpResponse.json({ error: { code: 'UNAUTHORIZED', message: 'Sessão expirada.' } }, { status: 401 }),
      ),
    );
    try {
      await expect(api.post('/english/cards', input)).rejects.toMatchObject({ status: 401 });
    } finally {
      localStorage.setItem('ritmo:demo-session', '1');
    }
  });
});

describe('CardsView', () => {
  it('lista os cartões com contagens, busca e filtros', async () => {
    const user = userEvent.setup();
    renderWithClient(<CardsView />);
    const list = await screen.findByRole('list', { name: 'Cartões de vocabulário' });
    const total = demoCards().length;
    expect(within(list).getAllByRole('listitem').length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: /^Todos\s*\d+$/ })).toHaveTextContent(String(total));
    expect(screen.getByText(/cartões vencem hoje/)).toBeInTheDocument();

    await user.type(screen.getByRole('searchbox', { name: 'Buscar cartões' }), 'DEPLOY');
    await waitFor(() => expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(2));
    expect(screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual(
      ["I'll keep you posted.", 'deploy'],
    );

    await user.clear(screen.getByRole('searchbox', { name: 'Buscar cartões' }));
    await user.click(screen.getByRole('button', { name: /^Dominados/ }));
    const mastered = demoCards().filter((c) => c.intervalDays >= 21).length;
    await waitFor(() => expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(mastered));
    expect(screen.getByRole('button', { name: /^Dominados/ })).toHaveAttribute('aria-pressed', 'true');

    await user.click(screen.getByRole('button', { name: /^Todos/ }));
    await user.selectOptions(screen.getByLabelText('Filtrar por etiqueta'), 'git');
    await waitFor(() => expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(3));
  });

  it('mostra um estado de busca vazia e limpa os filtros', async () => {
    const user = userEvent.setup();
    renderWithClient(<CardsView />);
    await user.type(await screen.findByRole('searchbox', { name: 'Buscar cartões' }), 'zzzz');
    expect(await screen.findByText('Nenhum cartão com esses filtros')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Limpar filtros' }));
    expect(await screen.findByRole('list', { name: 'Cartões de vocabulário' })).toBeInTheDocument();
  });

  it('adiciona, edita e apaga um cartão', async () => {
    const user = userEvent.setup();
    renderWithClient(<CardsView />);
    await user.click(await screen.findByRole('button', { name: /Novo cartão/ }));
    const dialog = await screen.findByRole('dialog');

    // Sem o significado, o formulário avisa e não salva.
    await user.type(within(dialog).getByLabelText('Em inglês'), 'latency');
    await user.click(within(dialog).getByRole('button', { name: 'Salvar' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Escreva o significado.');

    await user.type(within(dialog).getByLabelText('Significado'), 'atraso');
    await user.type(within(dialog).getByLabelText(/Etiquetas/), 'rede, rede, infra');
    await user.click(within(dialog).getByRole('button', { name: 'Salvar' }));
    await waitFor(() => expect(demoCards().some((c) => c.term === 'latency')).toBe(true));
    expect(demoCards().find((c) => c.term === 'latency')!.tags).toEqual(['rede', 'infra']);
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    await user.type(screen.getByRole('searchbox', { name: 'Buscar cartões' }), 'latency');
    await user.click(await screen.findByRole('button', { name: 'Editar: latency' }));
    const edit = await screen.findByRole('dialog');
    await user.clear(within(edit).getByLabelText('Significado'));
    await user.type(within(edit).getByLabelText('Significado'), 'demora de resposta');
    await user.click(within(edit).getByRole('button', { name: 'Salvar' }));
    await waitFor(() =>
      expect(demoCards().find((c) => c.term === 'latency')!.meaning).toBe('demora de resposta'),
    );

    await user.click(await screen.findByRole('button', { name: 'Editar: latency' }));
    const del = await screen.findByRole('dialog');
    await user.click(within(del).getByRole('button', { name: 'Excluir' }));
    await user.click(within(del).getByRole('button', { name: 'Excluir o cartão' }));
    await waitFor(() => expect(demoCards().some((c) => c.term === 'latency')).toBe(false));
  });

  it('mostra o erro do servidor quando o termo já existe', async () => {
    const user = userEvent.setup();
    renderWithClient(<CardsView />);
    await user.click(await screen.findByRole('button', { name: /Novo cartão/ }));
    const dialog = await screen.findByRole('dialog');
    await user.type(within(dialog).getByLabelText('Em inglês'), 'Deploy');
    await user.type(within(dialog).getByLabelText('Significado'), 'outro');
    await user.click(within(dialog).getByRole('button', { name: 'Salvar' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('já tem um cartão');
  });

  it('adicionar vários: mostra a prévia, ignora repetidas e só então salva', async () => {
    const user = userEvent.setup();
    renderWithClient(<CardsView />);
    await user.click(await screen.findByRole('button', { name: /Adicionar vários/ }));
    const dialog = await screen.findByRole('dialog');
    const before = demoCards().length;
    await user.click(within(dialog).getByRole('button', { name: 'Ver prévia' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Cole pelo menos uma linha');

    await user.click(within(dialog).getByLabelText('Lista de palavras'));
    await user.paste('latency - atraso\nDEPLOY - repetida\nthroughput - vazão\nlinha sem separador\nlatency - de novo');
    await user.click(within(dialog).getByRole('button', { name: 'Ver prévia' }));

    const preview = await within(dialog).findByRole('list', { name: 'Prévia dos cartões' });
    expect(within(preview).getAllByRole('listitem')).toHaveLength(5);
    expect(dialog).toHaveTextContent('2 novos · 3 ignoradas');
    expect(preview).toHaveTextContent('Já existe.');
    expect(preview).toHaveTextContent('Use o formato palavra - significado.');
    // Nada foi salvo ainda.
    expect(demoCards()).toHaveLength(before);

    await user.click(within(dialog).getByRole('button', { name: 'Adicionar 2 cartões' }));
    await waitFor(() => expect(demoCards()).toHaveLength(before + 2));
    expect(demoCards().find((c) => c.term === 'latency')!.kind).toBe('word');
  });

  it('o botão Ouvir só aparece com síntese de voz e fala em inglês', async () => {
    const user = userEvent.setup();
    renderWithClient(<CardsView />);
    await screen.findByRole('list', { name: 'Cartões de vocabulário' });
    expect(screen.queryByRole('button', { name: /^Ouvir/ })).not.toBeInTheDocument();
    cleanup();

    const { spoken } = stubSpeech();
    renderWithClient(<CardsView />);
    await user.click((await screen.findAllByRole('button', { name: /^Ouvir/ }))[0]!);
    expect(spoken).toHaveLength(1);
    expect(spoken[0]).toMatchObject({ lang: 'en-US' });
    expect(demoCards().map((c) => c.term)).toContain(spoken[0]!.text);
  });

  it('vocabulário vazio mostra o convite para adicionar', async () => {
    server.use(http.get('/api/v1/english/cards', () => HttpResponse.json([])));
    renderWithClient(<CardsView />);
    expect(await screen.findByText('Seu vocabulário está vazio')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Adicionar vários/ })).toBeInTheDocument();
  });
});

describe('ReviewView', () => {
  /** Avança o relógio "de mentira": cada nota conta como 2 minutos de estudo (o teto por toque). */
  function fastClock() {
    const real = Date.now.bind(Date);
    let offset = 0;
    vi.spyOn(Date, 'now').mockImplementation(() => real() + offset);
    return () => {
      offset += 180_000;
    };
  }

  it('mostra a frente do cartão mais atrasado, vira com espaço e avalia com o teclado', async () => {
    const user = userEvent.setup();
    renderWithClient(<ReviewView />);
    const count = dueNow().length;
    expect(await screen.findByText(`Faltam ${count} cartões`)).toBeInTheDocument();
    const first = dueNow().sort((a, b) => a.dueOn.localeCompare(b.dueOn))[0]!;
    expect(first.term).toBe('merge'); // o mais atrasado
    const front = screen.getByRole('region', { name: 'Frente do cartão' });
    expect(front).toHaveTextContent('merge');
    // O verso fica fora do alcance de quem lê a tela enquanto não vira.
    expect(screen.queryByRole('region', { name: 'Verso do cartão' })).not.toBeInTheDocument();
    expect(screen.queryByRole('group', { name: 'Como foi lembrar' })).not.toBeInTheDocument();

    await user.keyboard(' ');
    const back = await screen.findByRole('region', { name: 'Verso do cartão' });
    expect(back).toHaveTextContent(first.meaning);
    const grades = screen.getByRole('group', { name: 'Como foi lembrar' });
    // merge: reps 1, intervalo 1, ease 2.50 → de novo hoje, difícil 1 dia, bom 3 dias, fácil 6 dias.
    expect(within(grades).getByRole('button', { name: /^De novo: volta hoje/ })).toBeInTheDocument();
    expect(within(grades).getByRole('button', { name: 'Difícil: volta em 1 dia' })).toBeInTheDocument();
    expect(within(grades).getByRole('button', { name: 'Bom: volta em 3 dias' })).toBeInTheDocument();
    expect(within(grades).getByRole('button', { name: 'Fácil: volta em 6 dias' })).toBeInTheDocument();

    await user.keyboard('3');
    await waitFor(() => expect(demoCards().find((c) => c.id === first.id)).toMatchObject({ reps: 2, intervalDays: 3 }));
    expect(await screen.findByText(`Faltam ${count - 1} cartões`)).toBeInTheDocument();
    // O próximo cartão volta com a frente para cima.
    expect(screen.getByRole('region', { name: 'Frente do cartão' })).not.toHaveTextContent('merge');
    expect(screen.queryByRole('region', { name: 'Verso do cartão' })).not.toBeInTheDocument();
  });

  it('as teclas 1 a 4 só valem depois de virar', async () => {
    const user = userEvent.setup();
    renderWithClient(<ReviewView />);
    const count = dueNow().length;
    await screen.findByText(`Faltam ${count} cartões`);
    await user.keyboard('4');
    expect(screen.getByText(`Faltam ${count} cartões`)).toBeInTheDocument();
    expect(demoCardReviewsOn(today)).toBe(0);
  });

  it('"De novo" põe o cartão no fim da fila e a sessão só acaba quando ele passa', async () => {
    const user = userEvent.setup();
    const tick = fastClock();
    // Uma fila curta: só 2 vencidos.
    const keep = dueNow().slice(0, 2);
    server.use(http.get('/api/v1/english/cards', () => HttpResponse.json(keep)));
    renderWithClient(<ReviewView />);
    await screen.findByText('Faltam 2 cartões');

    await user.keyboard(' ');
    tick();
    await user.keyboard('1'); // de novo no primeiro
    expect(await screen.findByText('Faltam 2 cartões')).toBeInTheDocument(); // ainda 2 cartões diferentes
    expect(screen.getByRole('region', { name: 'Frente do cartão' })).toHaveTextContent(keep[1]!.term);

    await user.keyboard(' ');
    tick();
    await user.keyboard('4'); // fácil no segundo
    expect(await screen.findByText('Falta 1 cartão')).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Frente do cartão' })).toHaveTextContent(keep[0]!.term);

    await user.keyboard(' ');
    tick();
    await user.keyboard('3');
    expect(await screen.findByRole('heading', { name: 'Sessão concluída' })).toBeInTheDocument();
    expect(screen.getByText(/2 cartões revisados/)).toBeInTheDocument();
    // O cartão do "de novo" foi avaliado duas vezes no servidor, em ordem.
    await waitFor(() => expect(demoCardReviewsOn(today)).toBe(3));
    const again = demoCards().find((c) => c.id === keep[0]!.id)!;
    expect(again.lapses).toBe(keep[0]!.lapses + 1);
    expect(again.reps).toBe(1);
    expect(again.intervalDays).toBe(1); // depois do "de novo", o "bom" volta a 1 dia
  });

  it('lança 1 prática de leitura quando a sessão passou de 1 minuto', async () => {
    const user = userEvent.setup();
    const tick = fastClock();
    const posted: unknown[] = [];
    server.use(
      http.post('/api/v1/english/practice', async ({ request }) => {
        posted.push(await request.json());
        return HttpResponse.json({}, { status: 201 });
      }),
    );
    server.use(http.get('/api/v1/english/cards', () => HttpResponse.json(dueNow().slice(0, 2))));
    renderWithClient(<ReviewView />);
    await screen.findByText('Faltam 2 cartões');
    for (let i = 0; i < 2; i++) {
      await user.keyboard(' ');
      tick();
      await user.keyboard('3');
    }
    await screen.findByRole('heading', { name: 'Sessão concluída' });
    await waitFor(() => expect(posted).toHaveLength(1));
    expect(posted[0]).toMatchObject({ date: today, skill: 'reading', minutes: 4 });
    expect(await screen.findByRole('status')).toHaveTextContent('4 min de leitura');
  });

  it('sessão curta (menos de 1 minuto) não lança prática', async () => {
    const user = userEvent.setup();
    const posted: unknown[] = [];
    server.use(
      http.post('/api/v1/english/practice', async ({ request }) => {
        posted.push(await request.json());
        return HttpResponse.json({}, { status: 201 });
      }),
      http.get('/api/v1/english/cards', ({ request }) =>
        new URL(request.url).searchParams.has('due')
          ? HttpResponse.json(dueNow().slice(0, 1))
          : HttpResponse.json(demoCards()),
      ),
    );
    renderWithClient(<ReviewView />);
    await screen.findByText('Falta 1 cartão');
    await user.keyboard(' ');
    await user.keyboard('3');
    await screen.findByRole('heading', { name: 'Sessão concluída' });
    expect(posted).toHaveLength(0);
  });

  it('encerrar antes do fim mostra o resumo do que foi feito', async () => {
    const user = userEvent.setup();
    renderWithClient(<ReviewView />);
    await screen.findByText(`Faltam ${dueNow().length} cartões`);
    await user.keyboard(' ');
    await user.keyboard('3');
    await user.click(await screen.findByRole('button', { name: 'Encerrar' }));
    expect(await screen.findByRole('heading', { name: 'Sessão encerrada' })).toBeInTheDocument();
    expect(screen.getByText(/1 cartão revisado/)).toBeInTheDocument();
  });

  it('sem nada vencido, mostra quando o próximo cartão volta', async () => {
    const future = demoCards().map((c, i) => ({ ...c, dueOn: i === 0 ? '2099-01-02' : '2099-03-01' }));
    server.use(
      http.get('/api/v1/english/cards', ({ request }) =>
        HttpResponse.json(new URL(request.url).searchParams.has('due') ? [] : future),
      ),
    );
    renderWithClient(<ReviewView />);
    expect(await screen.findByText('Nada para revisar agora')).toBeInTheDocument();
    expect(await screen.findByText(/O próximo cartão volta em/)).toBeInTheDocument();
    expect(screen.getByText(/Próxima revisão: em/)).toBeInTheDocument();
  });

  it('sem nenhum cartão, orienta a adicionar vocabulário', async () => {
    server.use(http.get('/api/v1/english/cards', () => HttpResponse.json([])));
    renderWithClient(<ReviewView />);
    expect(await screen.findByText(/Você ainda não tem cartões/)).toBeInTheDocument();
  });

  it('se a nota não chega ao servidor, avisa e devolve o cartão à fila', async () => {
    const user = userEvent.setup();
    server.use(
      http.get('/api/v1/english/cards', () => HttpResponse.json(dueNow().slice(0, 1))),
      http.post('/api/v1/english/cards/:id/review', () =>
        HttpResponse.json({ error: { code: 'X', message: 'Servidor fora do ar.' } }, { status: 500 }),
      ),
    );
    renderWithClient(<ReviewView />);
    await screen.findByText('Falta 1 cartão');
    await user.keyboard(' ');
    await user.keyboard('3');
    // A fila reabre: o mesmo cartão volta para ser avaliado de novo.
    await waitFor(() => expect(screen.getByRole('region', { name: 'Frente do cartão' })).toBeInTheDocument());
    expect(screen.queryByRole('heading', { name: 'Sessão concluída' })).not.toBeInTheDocument();
  });
});

describe('DictationView', () => {
  const sentences = () => demoCards().map((c) => c.example);

  it('sem síntese de voz avisa e não deixa começar', async () => {
    renderWithClient(<DictationView />);
    expect(await screen.findByRole('alert')).toHaveTextContent('não tem voz');
    expect(screen.getByRole('button', { name: /Começar/ })).toBeDisabled();
  });

  it('avisa quando os cartões não têm frases de exemplo', async () => {
    stubSpeech();
    server.use(
      http.get('/api/v1/english/cards', () =>
        HttpResponse.json(demoCards().map((c) => ({ ...c, example: '' }))),
      ),
    );
    renderWithClient(<DictationView />);
    expect(await screen.findByText('Faltam frases para o ditado')).toBeInTheDocument();
  });

  it('uma rodada de 5 frases: ouve, escreve, confere e lança a prática de escuta', async () => {
    const user = userEvent.setup();
    const { spoken } = stubSpeech();
    const posted: unknown[] = [];
    server.use(
      http.post('/api/v1/english/practice', async ({ request }) => {
        posted.push(await request.json());
        return HttpResponse.json({}, { status: 201 });
      }),
    );
    renderWithClient(<DictationView />);
    await user.click(await screen.findByRole('button', { name: /Começar/ }));
    expect(await screen.findByText(/Frase 1/)).toBeInTheDocument();
    // A primeira frase já toca sozinha, em velocidade normal.
    expect(spoken).toHaveLength(1);
    expect(sentences()).toContain(spoken[0]!.text);

    // Frase 1: igual, mas com outra caixa e sem pontuação → perfeita.
    await user.type(
      screen.getByLabelText('Escreva o que você ouviu'),
      spoken[0]!.text.toLowerCase().replace(/[.,?!]/g, ''),
    );
    await user.click(screen.getByRole('button', { name: 'Conferir' }));
    expect(await screen.findByText('Perfeito! Você acertou a frase toda.')).toBeInTheDocument();

    // "Ouvir devagar" repete a frase mais lenta.
    await user.click(screen.getByRole('button', { name: /Ouvir devagar/ }));
    expect(spoken.at(-1)).toMatchObject({ text: spoken[0]!.text });
    expect(spoken.at(-1)!.rate).toBeLessThan(spoken[0]!.rate);

    await user.click(screen.getByRole('button', { name: 'Próxima frase' }));
    // Frase 2: errada de propósito.
    expect(await screen.findByText(/Frase 2/)).toBeInTheDocument();
    await user.type(screen.getByLabelText('Escreva o que você ouviu'), 'banana');
    await user.click(screen.getByRole('button', { name: 'Conferir' }));
    expect(await screen.findByText(/palavras certas\./)).toBeInTheDocument();
    expect(screen.getByText('O que você escreveu')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Próxima frase' }));

    // Frases 3 e 4: mostrar a frase sem digitar.
    for (const n of [3, 4]) {
      expect(await screen.findByText(new RegExp(`Frase ${n}`))).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: 'Mostrar a frase' }));
      await user.click(screen.getByRole('button', { name: 'Próxima frase' }));
    }
    expect(await screen.findByText(/Frase 5/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Mostrar a frase' }));
    await user.click(screen.getByRole('button', { name: 'Ver resultado' }));

    expect(await screen.findByRole('heading', { name: 'Rodada concluída' })).toBeInTheDocument();
    expect(screen.getByText(/1 de 5 frases perfeitas/)).toBeInTheDocument();
    await waitFor(() => expect(posted).toHaveLength(1));
    expect(posted[0]).toMatchObject({ date: today, skill: 'listening', minutes: 1 });
    expect(String((posted[0] as { note: string }).note)).toContain('1 perfeita');
    // O ditado não dá nota no SRS.
    expect(demoCardReviewsOn(today)).toBe(0);

    await user.click(screen.getByRole('button', { name: /Nova rodada/ }));
    expect(await screen.findByRole('button', { name: /Começar/ })).toBeInTheDocument();
  });
});
