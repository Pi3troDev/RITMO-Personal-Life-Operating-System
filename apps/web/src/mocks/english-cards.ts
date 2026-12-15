/**
 * Cartões do Centro de Inglês no modo demonstração: cerca de 30 cartões de exemplo e as rotas de
 * `/english/cards` (inclusive a revisão, que usa o mesmo `scheduleCard` do contrato). Este arquivo
 * é autossuficiente: `handlers.ts` só precisa espalhar `cardHandlers` na lista.
 */
import {
  addDaysToKey,
  CARD_LIMITS,
  DEFAULT_EASE,
  englishCardInputSchema,
  englishCardReviewInputSchema,
  scheduleCard,
  type CardKind,
  type EnglishCard,
} from '@ritmo/shared';
import { delay, http, HttpResponse, type HttpHandler } from 'msw';
import { toDateKey } from '@/lib/dates';

const API = '/api/v1';
// A mesma chave que `handlers.ts` usa para saber se há sessão de demonstração.
const SESSION_KEY = 'ritmo:demo-session';

const error = (status: number, code: string, message: string, details?: unknown) =>
  HttpResponse.json({ error: { code, message, details } }, { status });
const notFound = () => error(404, 'NOT_FOUND', 'Não encontramos este item.');

function hasSession(): boolean {
  try {
    return localStorage.getItem(SESSION_KEY) === '1';
  } catch {
    return false;
  }
}

/** Como a API: sem sessão, 401; com sessão, uma latência curta. */
function guarded<A extends unknown[]>(handler: (...args: A) => Response | Promise<Response>) {
  return async (...args: A) => {
    await delay(120);
    if (!hasSession()) return error(401, 'UNAUTHORIZED', 'Sua sessão expirou. Entre novamente.');
    return handler(...args);
  };
}

// ---- Dados de exemplo -------------------------------------------------------------------------------

interface Progress {
  /** Dias até vencer: negativo = atrasado, 0 = hoje. */
  due: number;
  reps?: number;
  interval?: number;
  ease?: number;
  lapses?: number;
}

type Seed = [kind: CardKind, term: string, meaning: string, example: string, tags: string[], progress?: Progress];

const SEEDS: Seed[] = [
  ['word', 'deploy', 'colocar uma versão no ar', 'We deploy the new version every Friday afternoon.', ['dev'], { due: 0, reps: 2, interval: 3 }],
  ['word', 'bug', 'defeito no código', 'I found a bug in the login form yesterday.', ['dev'], { due: 30, reps: 6, interval: 34, ease: 2.65 }],
  ['word', 'merge', 'juntar uma branch em outra', 'Please wait for the review before you merge this pull request.', ['dev', 'git'], { due: -2, reps: 1, interval: 1 }],
  ['word', 'branch', 'ramificação do código no Git', 'Create a new branch for each feature you work on.', ['dev', 'git'], { due: 9, reps: 4, interval: 12, ease: 2.6 }],
  ['word', 'commit', 'registrar uma mudança no Git', 'Write a short message in every commit.', ['dev', 'git'], { due: 40, reps: 7, interval: 45, ease: 2.8 }],
  ['word', 'feature', 'funcionalidade', 'The team is working on a new feature for the mobile app.', ['dev']],
  ['word', 'issue', 'problema ou tarefa registrada', 'Can you open an issue so we do not forget this?', ['dev', 'trabalho'], { due: 0, reps: 1, interval: 1 }],
  ['word', 'refactor', 'reorganizar o código sem mudar o que ele faz', 'I need some time to refactor this class before adding more code.', ['dev'], { due: 2, reps: 2, interval: 3, lapses: 1, ease: 2.3 }],
  ['word', 'deadline', 'prazo final', 'The deadline for the project is next Monday.', ['trabalho'], { due: 24, reps: 5, interval: 26, ease: 2.7 }],
  ['word', 'feedback', 'retorno sobre o seu trabalho', 'Thank you for the feedback on my pull request.', ['trabalho'], { due: 0, reps: 3, interval: 8, lapses: 1, ease: 2.35 }],
  ['word', 'dependency', 'biblioteca da qual o projeto depende', 'We should update every dependency before the release.', ['dev']],
  ['word', 'environment', 'ambiente (de desenvolvimento ou produção)', 'The bug only happens in the production environment.', ['dev'], { due: 5, reps: 3, interval: 6 }],
  ['word', 'release', 'versão publicada', 'The next release will include the new dashboard.', ['dev'], { due: 1, reps: 2, interval: 3 }],
  ['phrase', 'Could you walk me through it?', 'Você pode me explicar passo a passo?', 'Could you walk me through it? I am new to this part of the code.', ['reunião'], { due: 0, reps: 1, interval: 1 }],
  ['phrase', "Let's circle back on this.", 'Vamos voltar a esse assunto depois.', "We are out of time, so let's circle back on this tomorrow.", ['reunião']],
  ['phrase', "I'll keep you posted.", 'Eu te mantenho informado.', "I'll keep you posted as soon as the deploy finishes.", ['reunião'], { due: 7, reps: 3, interval: 9 }],
  ['phrase', 'Does that make sense?', 'Isso faz sentido?', 'I changed the plan a little. Does that make sense?', ['reunião', 'conversa'], { due: 0, reps: 2, interval: 3 }],
  ['phrase', "I'm not sure I follow.", 'Acho que não acompanhei.', "I'm not sure I follow. Could you say that again, please?", ['conversa'], { due: -1, reps: 0, interval: 0, lapses: 2, ease: 2.1 }],
  ['phrasal_verb', 'look into', 'investigar', 'I will look into the error and send you an update.', ['dev', 'trabalho'], { due: 0, reps: 2, interval: 3 }],
  ['phrasal_verb', 'set up', 'configurar, montar', 'It took me an hour to set up the database on my computer.', ['dev'], { due: 28, reps: 5, interval: 30, ease: 2.6 }],
  ['phrasal_verb', 'break down', 'quebrar, parar de funcionar; dividir em partes', 'The build server broke down again this morning.', ['dev'], { due: 3, reps: 3, interval: 4, lapses: 1 }],
  ['phrasal_verb', 'figure out', 'descobrir, entender', 'I could not figure out why the test was failing.', ['dev', 'conversa'], { due: 11, reps: 4, interval: 14, ease: 2.55 }],
  ['phrasal_verb', 'roll back', 'desfazer uma publicação, voltar à versão anterior', 'We had to roll back the update because of a serious error.', ['dev']],
  ['phrasal_verb', 'come up with', 'ter uma ideia, criar', 'She came up with a simple solution for the problem.', ['conversa'], { due: 0, reps: 1, interval: 1 }],
  ['phrasal_verb', 'point out', 'apontar, destacar', 'Thanks for pointing out that mistake in my code.', ['trabalho'], { due: 6, reps: 3, interval: 8 }],
  ['expression', 'on the same page', 'de acordo, com o mesmo entendimento', 'Before we start, I want to make sure we are on the same page.', ['reunião'], { due: 0, reps: 4, interval: 11, lapses: 1, ease: 2.4 }],
  ['expression', 'heads up', 'um aviso antecipado', 'Just a heads up: the server will be down tonight.', ['trabalho']],
  ['expression', 'piece of cake', 'muito fácil', 'The last exercise was a piece of cake.', ['conversa'], { due: 22, reps: 5, interval: 25 }],
  ['expression', 'in the loop', 'por dentro do assunto', 'Please keep me in the loop about the new project.', ['trabalho', 'reunião'], { due: 4, reps: 2, interval: 3 }],
  ['expression', 'ballpark figure', 'valor aproximado', 'Can you give me a ballpark figure for the cost?', ['trabalho']],
];

function seedCards(now: Date): EnglishCard[] {
  const today = toDateKey(now);
  return SEEDS.map(([kind, term, meaning, example, tags, progress], index) => {
    const reps = progress?.reps ?? 0;
    const interval = progress?.interval ?? 0;
    const created = new Date(now.getTime() - (SEEDS.length - index + 10) * 86_400_000);
    return {
      id: `card-${index + 1}`,
      kind,
      term,
      meaning,
      example,
      note: '',
      tags,
      ease: progress?.ease ?? DEFAULT_EASE,
      intervalDays: interval,
      reps,
      lapses: progress?.lapses ?? 0,
      // Sem progresso: cartão novo, que vence hoje.
      dueOn: addDaysToKey(today, progress?.due ?? 0),
      lastReviewedOn: reps > 0 || (progress?.lapses ?? 0) > 0 ? addDaysToKey(today, (progress?.due ?? 0) - interval) : null,
      createdAt: created.toISOString(),
    };
  });
}

// ---- Estado e contas -----------------------------------------------------------------------------------

let cards: EnglishCard[] = seedCards(new Date());
let nextId = 1000;
/** Revisões por dia (o servidor guarda um contador diário). */
const reviewsByDay = new Map<string, number>();

/** Volta os cartões ao que havia no começo (testes e novo login de demonstração). */
export function resetCardsDemo() {
  cards = seedCards(new Date());
  reviewsByDay.clear();
}

/** Para o resumo do modo demonstração, se quiser contar as revisões feitas aqui. */
export function demoCardReviewsOn(date: string): number {
  return reviewsByDay.get(date) ?? 0;
}

/** Os cartões do modo demonstração (cópia), para o resumo contar novos, aprendendo e dominados. */
export function demoCards(): EnglishCard[] {
  return cards.map((c) => ({ ...c }));
}

const sameTerm = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

const createBody = englishCardInputSchema.strict();
const reviewBody = englishCardReviewInputSchema.strict();

function invalid(issues: { message: string }[]) {
  return error(400, 'VALIDATION', issues[0]?.message ?? 'Dados inválidos.', issues);
}

type Ctx = { request: Request; params: Record<string, unknown> };

export const cardHandlers: HttpHandler[] = [
  http.get(
    `${API}/english/cards`,
    guarded(({ request }: Ctx) => {
      const due = new URL(request.url).searchParams.get('due');
      if (due === null) return HttpResponse.json([...cards].reverse());
      if (!/^\d{4}-\d{2}-\d{2}$/.test(due)) return error(400, 'VALIDATION', 'Data inválida.');
      const list = cards
        .filter((c) => c.dueOn <= due)
        .sort((a, b) => a.dueOn.localeCompare(b.dueOn))
        .slice(0, CARD_LIMITS.listMax);
      return HttpResponse.json(list);
    }),
  ),
  http.post(
    `${API}/english/cards`,
    guarded(async ({ request }: Ctx) => {
      const parsed = createBody.safeParse(await request.json());
      if (!parsed.success) return invalid(parsed.error.issues);
      if (cards.some((c) => sameTerm(c.term, parsed.data.term))) {
        return error(409, 'DUPLICATE', 'Você já tem um cartão com este termo.');
      }
      if (cards.length >= CARD_LIMITS.cards) {
        return error(409, 'LIMIT', `Você pode ter até ${CARD_LIMITS.cards} cartões.`);
      }
      const now = new Date();
      const created: EnglishCard = {
        id: `card-${++nextId}`,
        ...parsed.data,
        ease: DEFAULT_EASE,
        intervalDays: 0,
        reps: 0,
        lapses: 0,
        dueOn: toDateKey(now),
        lastReviewedOn: null,
        createdAt: now.toISOString(),
      };
      cards.push(created);
      return HttpResponse.json(created, { status: 201 });
    }),
  ),
  http.put(
    `${API}/english/cards/:id`,
    guarded(async ({ request, params }: Ctx) => {
      const card = cards.find((c) => c.id === params.id);
      if (!card) return notFound();
      const parsed = createBody.safeParse(await request.json());
      if (!parsed.success) return invalid(parsed.error.issues);
      if (cards.some((c) => c !== card && sameTerm(c.term, parsed.data.term))) {
        return error(409, 'DUPLICATE', 'Você já tem um cartão com este termo.');
      }
      Object.assign(card, parsed.data);
      return HttpResponse.json(card);
    }),
  ),
  http.delete(
    `${API}/english/cards/:id`,
    guarded(({ params }: Ctx) => {
      const before = cards.length;
      cards = cards.filter((c) => c.id !== params.id);
      return cards.length === before ? notFound() : new HttpResponse(null, { status: 204 });
    }),
  ),
  http.post(
    `${API}/english/cards/:id/review`,
    guarded(async ({ request, params }: Ctx) => {
      const card = cards.find((c) => c.id === params.id);
      if (!card) return notFound();
      const parsed = reviewBody.safeParse(await request.json());
      if (!parsed.success) return invalid(parsed.error.issues);
      const { date, grade } = parsed.data;
      const today = toDateKey(new Date());
      // A mesma regra do servidor: no máximo 1 dia no futuro e 7 no passado.
      if (date > addDaysToKey(today, 1) || date < addDaysToKey(today, -7)) {
        return error(400, 'VALIDATION', 'A data da revisão está fora do prazo aceito.');
      }
      Object.assign(card, scheduleCard(card, grade, date), { lastReviewedOn: date });
      reviewsByDay.set(date, (reviewsByDay.get(date) ?? 0) + 1);
      return HttpResponse.json(card);
    }),
  ),
];

/**
 * POST /english/practice mínimo: só devolve 201. Use apenas se `handlers.ts` ainda não tiver a rota
 * de prática de verdade (a dele guarda o registro; esta não).
 */
export const practiceFallbackHandler: HttpHandler = http.post(
  `${API}/english/practice`,
  guarded(async ({ request }: Ctx) => {
    const body = (await request.json()) as Record<string, unknown>;
    return HttpResponse.json(
      { id: `practice-${++nextId}`, note: '', ...body, createdAt: new Date().toISOString() },
      { status: 201 },
    );
  }),
);
