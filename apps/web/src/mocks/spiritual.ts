/**
 * Espiritualidade no modo demonstração: dados de exemplo e as regras da API. Tudo fica na memória
 * do navegador e some ao recarregar.
 */
import {
  BIBLE_BOOKS,
  biblePlanInputSchema,
  devotionalInputSchema,
  fastInputSchema,
  journalEntryInputSchema,
  prayerLogInputSchema,
  prayerRequestInputSchema,
  savedVerseInputSchema,
  type BiblePlan,
  type BiblePlanScope,
  type Devotional,
  type Fast,
  type JournalEntry,
  type PrayerLog,
  type PrayerRequest,
  type SavedVerse,
} from '@ritmo/shared';
import { differenceInCalendarDays, format, subDays, subHours } from 'date-fns';
import { delay, http, HttpResponse } from 'msw';
import { fromDateKey } from '@/lib/dates';

const PATH = '/api/v1/spiritual';
const SESSION_KEY = 'ritmo:demo-session';

interface SpiritualState {
  chapters: { book: string; chapter: number; readOn: string }[];
  plan: { scope: BiblePlanScope; targetDate: string } | null;
  prayers: PrayerRequest[];
  logs: PrayerLog[];
  fasts: Fast[];
  devotionals: Devotional[];
  verses: SavedVerse[];
  journal: JournalEntry[];
  nextId: number;
}

const key = (date: Date) => format(date, 'yyyy-MM-dd');
const today = () => key(new Date());
const daysAgo = (n: number) => key(subDays(new Date(), n));

function seed(): SpiritualState {
  const read = (book: string, upTo: number, ago: number) =>
    Array.from({ length: upTo }, (_, i) => ({ book, chapter: i + 1, readOn: daysAgo(ago) }));
  return {
    chapters: [...read('JHN', 6, 1), ...read('PSA', 23, 3), ...read('RUT', 4, 5)],
    plan: null,
    prayers: [
      {
        id: 'prayer-1',
        title: 'Sabedoria para as decisões do trabalho',
        details: '',
        status: 'active',
        testimony: '',
        answeredOn: null,
        createdAt: subDays(new Date(), 6).toISOString(),
      },
      {
        id: 'prayer-2',
        title: 'Recuperação de um amigo',
        details: '',
        status: 'answered',
        testimony: 'Exemplo de testemunho: ele já está em casa.',
        answeredOn: daysAgo(2),
        createdAt: subDays(new Date(), 20).toISOString(),
      },
    ],
    logs: [{ id: 'log-1', date: daysAgo(1), minutes: 15, note: '', requestId: 'prayer-1' }],
    fasts: [
      {
        id: 'fast-1',
        type: 'De uma refeição',
        startedAt: subHours(subDays(new Date(), 8), 6).toISOString(),
        endedAt: subDays(new Date(), 8).toISOString(),
        purpose: 'Buscar direção.',
        notes: '',
      },
    ],
    devotionals: [
      {
        id: 'devotional-1',
        date: daysAgo(1),
        passage: 'Salmos 23',
        message: 'Exemplo: descansar e confiar.',
        application: 'Começar o dia sem pressa.',
      },
    ],
    verses: [],
    journal: [{ id: 'journal-1', date: daysAgo(1), text: 'Pela família reunida no domingo.' }],
    nextId: 100,
  };
}

let state = seed();

export function resetSpiritual() {
  state = seed();
}

// ---- Contas ------------------------------------------------------------------------------------

function planView(): BiblePlan | null {
  if (!state.plan) return null;
  const { scope, targetDate } = state.plan;
  const books = BIBLE_BOOKS.filter(
    (b) => scope === 'bible' || b.testament === (scope === 'old_testament' ? 'old' : 'new'),
  );
  const codes = new Set(books.map((b) => b.code));
  const totalChapters = books.reduce((sum, b) => sum + b.chapters, 0);
  const readChapters = state.chapters.filter((c) => codes.has(c.book)).length;
  const daysLeft = Math.max(0, differenceInCalendarDays(fromDateKey(targetDate), new Date()) + 1);
  const remaining = totalChapters - readChapters;
  return {
    scope,
    targetDate,
    totalChapters,
    readChapters,
    daysLeft,
    chaptersPerDay: daysLeft && remaining > 0 ? Math.ceil(remaining / daysLeft) : null,
  };
}

function progress() {
  const byBook = new Map<string, number[]>();
  for (const { book, chapter } of state.chapters) {
    byBook.set(book, [...(byBook.get(book) ?? []), chapter].sort((a, b) => a - b));
  }
  return {
    books: [...byBook].map(([book, chapters]) => ({ book, chapters })),
    chaptersToday: state.chapters.filter((c) => c.readOn === today()).length,
    plan: planView(),
  };
}

function mark(book: string, chapter: number) {
  if (!state.chapters.some((c) => c.book === book && c.chapter === chapter)) {
    state.chapters.push({ book, chapter, readOn: today() });
  }
}

// ---- Rotas -------------------------------------------------------------------------------------

const error = (status: number, code: string, message: string) =>
  HttpResponse.json({ error: { code, message } }, { status });
const notFound = () => error(404, 'NOT_FOUND', 'Não encontramos este item.');
const invalid = (message = 'Dados inválidos.') => error(400, 'VALIDATION', message);
const noContent = () => new HttpResponse(null, { status: 204 });

/** Só responde com a sessão de demonstração aberta, depois de uma pequena espera. */
async function authorized(respond: () => Response | Promise<Response>) {
  await delay(120);
  let signedIn = false;
  try {
    signedIn = localStorage.getItem(SESSION_KEY) === '1';
  } catch {
    /* sem armazenamento, sem sessão */
  }
  return signedIn ? respond() : error(401, 'UNAUTHORIZED', 'Sua sessão expirou. Entre novamente.');
}

const withBook = (code: unknown, respond: (book: (typeof BIBLE_BOOKS)[number]) => Response) =>
  authorized(() => {
    const book = BIBLE_BOOKS.find((b) => b.code === code);
    return book ? respond(book) : notFound();
  });

interface Parser<T> {
  safeParse: (
    body: unknown,
  ) => { success: true; data: T } | { success: false; error: { issues: { message: string }[] } };
}

/** Valida o corpo com o mesmo schema da tela e entrega os dados prontos. */
async function body<T>(request: Request, schema: Parser<T>, respond: (data: T) => Response) {
  const parsed = schema.safeParse(await request.json());
  return parsed.success ? respond(parsed.data) : invalid(parsed.error.issues[0]?.message);
}

/** Apaga o item de uma coleção; 404 se não existir. */
function remove<K extends 'prayers' | 'logs' | 'fasts' | 'verses' | 'journal'>(
  collection: K,
  id: unknown,
) {
  const list: { id: string }[] = state[collection];
  const index = list.findIndex((item) => item.id === id);
  if (index < 0) return notFound();
  list.splice(index, 1);
  return noContent();
}

const nextId = (prefix: string) => `${prefix}-${state.nextId++}`;

export const spiritualHandlers = [
  // ---- Bíblia
  http.get(`${PATH}/bible`, () => authorized(() => HttpResponse.json(progress()))),
  // As rotas da meta vêm antes de `/bible/:book`.
  http.put(`${PATH}/bible/plan`, ({ request }) =>
    authorized(() =>
      body(request, biblePlanInputSchema, (data) => {
        state.plan = data;
        return noContent();
      }),
    ),
  ),
  http.delete(`${PATH}/bible/plan`, () =>
    authorized(() => {
      if (!state.plan) return notFound();
      state.plan = null;
      return noContent();
    }),
  ),
  http.put(`${PATH}/bible/:book/chapters/:chapter`, ({ params }) =>
    withBook(params.book, (book) => {
      const chapter = Number(params.chapter);
      if (!(chapter >= 1 && chapter <= book.chapters)) return notFound();
      mark(book.code, chapter);
      return noContent();
    }),
  ),
  http.delete(`${PATH}/bible/:book/chapters/:chapter`, ({ params }) =>
    withBook(params.book, (book) => {
      const before = state.chapters.length;
      state.chapters = state.chapters.filter(
        (c) => !(c.book === book.code && c.chapter === Number(params.chapter)),
      );
      return state.chapters.length < before ? noContent() : notFound();
    }),
  ),
  http.put(`${PATH}/bible/:book`, ({ params }) =>
    withBook(params.book, (book) => {
      for (let chapter = 1; chapter <= book.chapters; chapter++) mark(book.code, chapter);
      return noContent();
    }),
  ),
  http.delete(`${PATH}/bible/:book`, ({ params }) =>
    withBook(params.book, (book) => {
      const before = state.chapters.length;
      state.chapters = state.chapters.filter((c) => c.book !== book.code);
      return state.chapters.length < before ? noContent() : notFound();
    }),
  ),

  // ---- oração
  http.get(`${PATH}/prayer-requests`, () =>
    authorized(() =>
      HttpResponse.json([...state.prayers].sort((a, b) => b.createdAt.localeCompare(a.createdAt))),
    ),
  ),
  http.post(`${PATH}/prayer-requests`, ({ request }) =>
    authorized(() =>
      body(request, prayerRequestInputSchema, (data) => {
        const status = data.status ?? 'active';
        const prayer: PrayerRequest = {
          ...data,
          id: nextId('prayer'),
          status,
          answeredOn: status === 'answered' ? today() : null,
          createdAt: new Date().toISOString(),
        };
        state.prayers.push(prayer);
        return HttpResponse.json(prayer, { status: 201 });
      }),
    ),
  ),
  http.put(`${PATH}/prayer-requests/:id`, ({ request, params }) =>
    authorized(() =>
      body(request, prayerRequestInputSchema, (data) => {
        const prayer = state.prayers.find((p) => p.id === params.id);
        if (!prayer) return notFound();
        const status = data.status ?? prayer.status;
        let answeredOn = prayer.answeredOn;
        if (status === 'answered') answeredOn ??= today();
        if (status === 'active') answeredOn = null;
        Object.assign(prayer, { ...data, status, answeredOn });
        return HttpResponse.json(prayer);
      }),
    ),
  ),
  http.delete(`${PATH}/prayer-requests/:id`, ({ params }) =>
    authorized(() => {
      for (const log of state.logs) if (log.requestId === params.id) log.requestId = null;
      return remove('prayers', params.id);
    }),
  ),
  http.get(`${PATH}/prayer-logs`, () =>
    authorized(() =>
      HttpResponse.json([...state.logs].reverse().sort((a, b) => b.date.localeCompare(a.date))),
    ),
  ),
  http.post(`${PATH}/prayer-logs`, ({ request }) =>
    authorized(() =>
      body(request, prayerLogInputSchema, (data) => {
        if (data.requestId && !state.prayers.some((p) => p.id === data.requestId)) {
          return notFound();
        }
        const log: PrayerLog = {
          id: nextId('log'),
          date: data.date ?? today(),
          minutes: data.minutes ?? null,
          note: data.note,
          requestId: data.requestId ?? null,
        };
        state.logs.push(log);
        return HttpResponse.json(log, { status: 201 });
      }),
    ),
  ),
  http.delete(`${PATH}/prayer-logs/:id`, ({ params }) =>
    authorized(() => remove('logs', params.id)),
  ),

  // ---- jejum
  http.get(`${PATH}/fasts`, () =>
    authorized(() =>
      HttpResponse.json([...state.fasts].sort((a, b) => b.startedAt.localeCompare(a.startedAt))),
    ),
  ),
  http.post(`${PATH}/fasts`, ({ request }) =>
    authorized(() =>
      body(request, fastInputSchema, (data) => {
        const fast: Fast = {
          ...data,
          id: nextId('fast'),
          startedAt: data.startedAt ?? new Date().toISOString(),
          endedAt: data.endedAt ?? null,
        };
        if (!fast.endedAt && state.fasts.some((f) => !f.endedAt)) {
          return error(409, 'CONFLICT', 'Já há um jejum em andamento. Encerre-o antes.');
        }
        state.fasts.push(fast);
        return HttpResponse.json(fast, { status: 201 });
      }),
    ),
  ),
  http.put(`${PATH}/fasts/:id`, ({ request, params }) =>
    authorized(() =>
      body(request, fastInputSchema, (data) => {
        const fast = state.fasts.find((f) => f.id === params.id);
        if (!fast) return notFound();
        const endedAt = data.endedAt ?? null;
        if (!endedAt && state.fasts.some((f) => !f.endedAt && f !== fast)) {
          return error(409, 'CONFLICT', 'Já há um jejum em andamento. Encerre-o antes.');
        }
        Object.assign(fast, { ...data, startedAt: data.startedAt ?? fast.startedAt, endedAt });
        return HttpResponse.json(fast);
      }),
    ),
  ),
  http.post(`${PATH}/fasts/:id/end`, ({ params }) =>
    authorized(() => {
      const fast = state.fasts.find((f) => f.id === params.id);
      if (!fast) return notFound();
      if (fast.endedAt) return error(409, 'CONFLICT', 'Este jejum já foi encerrado.');
      fast.endedAt = new Date().toISOString();
      return HttpResponse.json(fast);
    }),
  ),
  http.delete(`${PATH}/fasts/:id`, ({ params }) => authorized(() => remove('fasts', params.id))),

  // ---- devocional
  http.get(`${PATH}/devotionals`, () =>
    authorized(() =>
      HttpResponse.json([...state.devotionals].sort((a, b) => b.date.localeCompare(a.date))),
    ),
  ),
  http.put(`${PATH}/devotionals/:date`, ({ request, params }) =>
    authorized(() =>
      body(request, devotionalInputSchema, (data) => {
        const date = String(params.date);
        if (date > today()) return invalid('Use uma data entre 2000 e hoje.');
        let devotional = state.devotionals.find((d) => d.date === date);
        if (!devotional) {
          devotional = { ...data, id: nextId('devotional'), date };
          state.devotionals.push(devotional);
        }
        Object.assign(devotional, data);
        return HttpResponse.json(devotional);
      }),
    ),
  ),
  http.delete(`${PATH}/devotionals/:date`, ({ params }) =>
    authorized(() => {
      const before = state.devotionals.length;
      state.devotionals = state.devotionals.filter((d) => d.date !== params.date);
      return state.devotionals.length < before ? noContent() : notFound();
    }),
  ),

  // ---- versículos
  http.get(`${PATH}/verses`, () =>
    authorized(() => HttpResponse.json([...state.verses].reverse())),
  ),
  http.post(`${PATH}/verses`, ({ request }) =>
    authorized(() =>
      body(request, savedVerseInputSchema, (data) => {
        const verse = { ...data, id: nextId('verse'), createdAt: new Date().toISOString() };
        state.verses.push(verse);
        return HttpResponse.json(verse, { status: 201 });
      }),
    ),
  ),
  http.put(`${PATH}/verses/:id`, ({ request, params }) =>
    authorized(() =>
      body(request, savedVerseInputSchema, (data) => {
        const verse = state.verses.find((v) => v.id === params.id);
        if (!verse) return notFound();
        Object.assign(verse, data);
        return HttpResponse.json(verse);
      }),
    ),
  ),
  http.delete(`${PATH}/verses/:id`, ({ params }) => authorized(() => remove('verses', params.id))),

  // ---- gratidão
  http.get(`${PATH}/journal`, () =>
    authorized(() =>
      HttpResponse.json([...state.journal].reverse().sort((a, b) => b.date.localeCompare(a.date))),
    ),
  ),
  http.post(`${PATH}/journal`, ({ request }) =>
    authorized(() =>
      body(request, journalEntryInputSchema, (data) => {
        const entry = { id: nextId('journal'), date: data.date ?? today(), text: data.text };
        state.journal.push(entry);
        return HttpResponse.json(entry, { status: 201 });
      }),
    ),
  ),
  http.put(`${PATH}/journal/:id`, ({ request, params }) =>
    authorized(() =>
      body(request, journalEntryInputSchema, (data) => {
        const entry = state.journal.find((e) => e.id === params.id);
        if (!entry) return notFound();
        Object.assign(entry, data);
        return HttpResponse.json(entry);
      }),
    ),
  ),
  http.delete(`${PATH}/journal/:id`, ({ params }) =>
    authorized(() => remove('journal', params.id)),
  ),
];
