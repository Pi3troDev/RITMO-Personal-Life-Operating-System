/**
 * Leitura no modo demonstração: livros de exemplo e as contas que a API faz (avanço, situação,
 * registro do dia, ritmo e resumo). Tudo fica na memória do navegador e some ao recarregar.
 */
import {
  BOOK_COVER_TYPES,
  bookInputSchema,
  bookProgressInputSchema,
  bookQuoteInputSchema,
  type Book,
  type BookInput,
  type BookQuote,
  type BookStatus,
  type ReadingLog,
} from '@ritmo/shared';
import { addDays, differenceInCalendarDays, format, subDays } from 'date-fns';
import { delay, http, HttpResponse } from 'msw';
import { fromDateKey } from '@/lib/dates';

const PATH = '/api/v1/books';
const SESSION_KEY = 'ritmo:demo-session';
const WINDOW_DAYS = 14;

type BookRecord = Omit<
  Book,
  'progress' | 'pagesPerDay' | 'estimatedFinish' | 'hasCover' | 'coverVersion'
>;
type LogRecord = Omit<ReadingLog, 'pages'> & { bookId: string };
type QuoteRecord = BookQuote & { bookId: string };

interface ReadingState {
  books: BookRecord[];
  logs: LogRecord[];
  quotes: QuoteRecord[];
  covers: Map<string, { body: Blob; version: number }>;
  nextId: number;
}

const key = (date: Date) => format(date, 'yyyy-MM-dd');
const today = () => key(new Date());
const daysAgo = (n: number) => key(subDays(new Date(), n));

function seed(): ReadingState {
  const book = (
    id: string,
    title: string,
    author: string,
    category: string,
    totalPages: number,
    currentPage: number,
    status: BookStatus,
    extra: Partial<BookRecord> = {},
  ): BookRecord => ({
    id,
    title,
    author,
    category,
    totalPages,
    currentPage,
    status,
    link: null,
    notes: '',
    rating: null,
    startedOn: status === 'want_to_read' ? null : daysAgo(20),
    finishedOn: status === 'finished' ? daysAgo(9) : null,
    createdAt: subDays(new Date(), 30).toISOString(),
    ...extra,
  });
  const log = (id: string, bookId: string, ago: number, startPage: number, endPage: number) => ({
    id,
    bookId,
    date: daysAgo(ago),
    startPage,
    endPage,
  });
  return {
    books: [
      book('book-1', 'Arquitetura Limpa', 'Robert C. Martin', 'Arquitetura', 432, 148, 'reading'),
      book('book-2', 'Entendendo Algoritmos', 'Aditya Bhargava', 'Boas práticas', 264, 196, 'reading'),
      book('book-3', 'O Programador Pragmático', 'Andrew Hunt e David Thomas', 'Carreira', 352, 352, 'finished', { rating: 5 }),
      book('book-4', 'Refatoração', 'Martin Fowler', 'Boas práticas', 456, 0, 'want_to_read'),
      book('book-5', 'Domain-Driven Design', 'Eric Evans', 'Arquitetura', 528, 90, 'paused'),
    ],
    logs: [
      log('log-1', 'book-1', 5, 100, 112),
      log('log-2', 'book-1', 2, 112, 130),
      log('log-3', 'book-1', 1, 130, 148),
      log('log-4', 'book-2', 3, 160, 182),
      log('log-5', 'book-2', 1, 182, 196),
    ],
    quotes: [
      {
        id: 'quote-1',
        bookId: 'book-1',
        text: 'Trecho de exemplo: guarde aqui as frases que você quer reler.',
        page: 42,
        comment: 'Exemplo de comentário.',
        createdAt: subDays(new Date(), 4).toISOString(),
      },
    ],
    covers: new Map(),
    nextId: 100,
  };
}

let state = seed();

export function resetReading() {
  state = seed();
}

// ---- Contas -----------------------------------------------------------------------------------

function view(record: BookRecord): Book {
  const from = daysAgo(WINDOW_DAYS - 1);
  const recent = state.logs.filter((l) => l.bookId === record.id && l.date >= from);
  let pagesPerDay: number | null = null;
  let estimatedFinish: string | null = null;
  if (record.status === 'reading' && recent.length) {
    const first = recent.map((l) => l.date).sort()[0]!;
    const pages = recent.reduce((sum, l) => sum + l.endPage - l.startPage, 0);
    const pace = pages / (differenceInCalendarDays(new Date(), fromDateKey(first)) + 1);
    pagesPerDay = Math.max(1, Math.round(pace));
    estimatedFinish = key(addDays(new Date(), Math.ceil((record.totalPages - record.currentPage) / pace)));
  }
  const cover = state.covers.get(record.id);
  return {
    ...record,
    progress: Math.floor((record.currentPage * 100) / record.totalPages),
    pagesPerDay,
    estimatedFinish,
    hasCover: cover !== undefined,
    coverVersion: cover?.version ?? null,
  };
}

function changeStatus(book: BookRecord, next: BookStatus, finishedOn?: string | null) {
  if (next === 'finished') {
    book.currentPage = book.totalPages;
    book.finishedOn = finishedOn || book.finishedOn || today();
  } else {
    if (book.status === 'finished' && next === 'want_to_read') {
      book.currentPage = 0;
      book.startedOn = null;
    }
    book.finishedOn = null;
  }
  if (next === 'reading' && !book.startedOn) book.startedOn = today();
  book.status = next;
}

function apply(book: BookRecord, input: BookInput) {
  Object.assign(book, {
    title: input.title,
    author: input.author,
    category: input.category,
    totalPages: input.totalPages,
    currentPage: Math.min(book.currentPage, input.totalPages),
    link: input.link || null,
    notes: input.notes,
    rating: input.rating ?? null,
  });
  changeStatus(book, input.status ?? book.status, input.finishedOn);
}

function setPage(book: BookRecord, page: number) {
  const previous = book.currentPage;
  book.currentPage = page;
  if (page === book.totalPages) changeStatus(book, 'finished');
  else if (page > 0 || book.status === 'finished') changeStatus(book, 'reading');

  const log = state.logs.find((l) => l.bookId === book.id && l.date === today());
  if (log && page > log.startPage) log.endPage = page;
  else if (log) state.logs = state.logs.filter((l) => l !== log);
  else if (page > previous) {
    state.logs.push({
      id: `log-${state.nextId++}`,
      bookId: book.id,
      date: today(),
      startPage: previous,
      endPage: page,
    });
  }
}

function summary() {
  const byDay = new Map<string, number>();
  for (const log of state.logs) {
    byDay.set(log.date, (byDay.get(log.date) ?? 0) + log.endPage - log.startPage);
  }
  const days = Array.from({ length: WINDOW_DAYS }, (_, i) => {
    const date = daysAgo(WINDOW_DAYS - 1 - i);
    return { date, pages: byDay.get(date) ?? 0 };
  });
  let streakDays = 0;
  for (let n = byDay.has(today()) ? 0 : 1; byDay.has(daysAgo(n)); n++) streakDays++;
  const year = today().slice(0, 4);
  return {
    pagesToday: byDay.get(today()) ?? 0,
    pagesLast7: days.slice(-7).reduce((sum, d) => sum + d.pages, 0),
    streakDays,
    finishedThisYear: state.books.filter((b) => b.finishedOn?.startsWith(year)).length,
    days,
  };
}

// ---- Rotas ------------------------------------------------------------------------------------

const error = (status: number, code: string, message: string) =>
  HttpResponse.json({ error: { code, message } }, { status });
const notFound = () => error(404, 'NOT_FOUND', 'Não encontramos este item.');
const invalid = (issues: { message: string }[]) =>
  error(400, 'VALIDATION', issues[0]?.message ?? 'Dados inválidos.');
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

/** Responde sobre um livro que existe; senão, 404. */
const withBook = (id: unknown, respond: (book: BookRecord) => Response | Promise<Response>) =>
  authorized(() => {
    const book = state.books.find((b) => b.id === id);
    return book ? respond(book) : notFound();
  });

export const readingHandlers = [
  http.get(PATH, () =>
    authorized(() =>
      HttpResponse.json([...state.books].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map(view)),
    ),
  ),
  http.get(`${PATH}/summary`, () => authorized(() => HttpResponse.json(summary()))),
  http.post(PATH, ({ request }) =>
    authorized(async () => {
      const parsed = bookInputSchema.safeParse(await request.json());
      if (!parsed.success) return invalid(parsed.error.issues);
      const { currentPage = 0, totalPages } = parsed.data;
      if (currentPage > totalPages) {
        return error(400, 'VALIDATION', `O livro tem ${totalPages} páginas.`);
      }
      const book: BookRecord = {
        id: `book-${state.nextId++}`,
        currentPage,
        status: currentPage > 0 ? 'reading' : 'want_to_read',
        startedOn: null,
        finishedOn: null,
        createdAt: new Date().toISOString(),
        title: '',
        author: '',
        category: '',
        totalPages,
        link: null,
        notes: '',
        rating: null,
      };
      apply(book, parsed.data);
      state.books.push(book);
      return HttpResponse.json(view(book), { status: 201 });
    }),
  ),
  http.put(`${PATH}/:id`, ({ request, params }) =>
    withBook(params.id, async (book) => {
      const parsed = bookInputSchema.safeParse(await request.json());
      if (!parsed.success) return invalid(parsed.error.issues);
      apply(book, parsed.data);
      return HttpResponse.json(view(book));
    }),
  ),
  http.put(`${PATH}/:id/progress`, ({ request, params }) =>
    withBook(params.id, async (book) => {
      const parsed = bookProgressInputSchema.safeParse(await request.json());
      if (!parsed.success) return invalid(parsed.error.issues);
      if (parsed.data.page > book.totalPages) {
        return error(400, 'VALIDATION', `O livro tem ${book.totalPages} páginas.`);
      }
      setPage(book, parsed.data.page);
      return HttpResponse.json(view(book));
    }),
  ),
  http.delete(`${PATH}/:id`, ({ params }) =>
    withBook(params.id, (book) => {
      state.books = state.books.filter((b) => b !== book);
      state.logs = state.logs.filter((l) => l.bookId !== book.id);
      state.quotes = state.quotes.filter((q) => q.bookId !== book.id);
      state.covers.delete(book.id);
      return noContent();
    }),
  ),

  // ---- capa
  http.put(`${PATH}/:id/cover`, ({ request, params }) =>
    withBook(params.id, async (book) => {
      const file = (await request.formData()).get('file');
      if (!(file instanceof Blob) || !(BOOK_COVER_TYPES as readonly string[]).includes(file.type)) {
        return error(400, 'VALIDATION', 'Formato não aceito. Use JPG ou PNG.');
      }
      state.covers.set(book.id, { body: file, version: state.nextId++ });
      return HttpResponse.json(view(book));
    }),
  ),
  http.get(`${PATH}/:id/cover`, ({ params }) =>
    withBook(params.id, (book) => {
      const cover = state.covers.get(book.id);
      return cover
        ? new HttpResponse(cover.body, { headers: { 'Content-Type': cover.body.type } })
        : notFound();
    }),
  ),
  http.delete(`${PATH}/:id/cover`, ({ params }) =>
    withBook(params.id, (book) => {
      state.covers.delete(book.id);
      return noContent();
    }),
  ),

  // ---- histórico
  http.get(`${PATH}/:id/logs`, ({ params }) =>
    withBook(params.id, (book) =>
      HttpResponse.json(
        state.logs
          .filter((l) => l.bookId === book.id)
          .sort((a, b) => b.date.localeCompare(a.date))
          .map((l) => ({ ...l, pages: l.endPage - l.startPage })),
      ),
    ),
  ),
  http.delete(`${PATH}/:id/logs/:logId`, ({ params }) =>
    withBook(params.id, (book) => {
      const log = state.logs.find((l) => l.id === params.logId && l.bookId === book.id);
      if (!log) return notFound();
      state.logs = state.logs.filter((l) => l !== log);
      return noContent();
    }),
  ),

  // ---- citações
  http.get(`${PATH}/:id/quotes`, ({ params }) =>
    withBook(params.id, (book) =>
      HttpResponse.json(state.quotes.filter((q) => q.bookId === book.id).reverse()),
    ),
  ),
  http.post(`${PATH}/:id/quotes`, ({ request, params }) =>
    withBook(params.id, async (book) => {
      const parsed = bookQuoteInputSchema.safeParse(await request.json());
      if (!parsed.success) return invalid(parsed.error.issues);
      const quote: QuoteRecord = {
        id: `quote-${state.nextId++}`,
        bookId: book.id,
        text: parsed.data.text,
        page: parsed.data.page ?? null,
        comment: parsed.data.comment,
        createdAt: new Date().toISOString(),
      };
      state.quotes.push(quote);
      return HttpResponse.json(quote, { status: 201 });
    }),
  ),
  http.delete(`${PATH}/:id/quotes/:quoteId`, ({ params }) =>
    withBook(params.id, (book) => {
      const quote = state.quotes.find((q) => q.id === params.quoteId && q.bookId === book.id);
      if (!quote) return notFound();
      state.quotes = state.quotes.filter((q) => q !== quote);
      return noContent();
    }),
  ),
];
