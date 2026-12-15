/**
 * Centro de Inglês no modo demonstração: dados de exemplo e as contas que a API faz (resumo,
 * sequência, minutos por habilidade). Prática, diário, aulas e configurações ficam na memória do
 * navegador (somem ao recarregar). Os cartões são de `english-cards.ts`: o resumo só LÊ a lista
 * deles (`demoCards`) e o contador de revisões do dia (`demoCardReviewsOn`).
 */
import {
  DEFAULT_ENGLISH_SETTINGS,
  ENGLISH_LIMITS,
  ENGLISH_SKILLS,
  englishClassInputSchema,
  englishEntryInputSchema,
  englishPracticeInputSchema,
  englishSettingsInputSchema,
  type AgendaItem,
  type EnglishCard,
  type EnglishClass,
  type EnglishEntry,
  type EnglishPractice,
  type EnglishSettings,
  type EnglishSkill,
  type EnglishSummary,
} from '@ritmo/shared';
import { addDays, eachDayOfInterval, format, getDay, startOfWeek, subDays } from 'date-fns';
import { delay, http, HttpResponse } from 'msw';
import { countWords } from '@/features/english/logic';
import { promptOfDay } from '@/features/english/prompts';
import { fromDateKey, toDateKey } from '@/lib/dates';
import { demoCardReviewsOn, demoCards } from './english-cards';

const PATH = '/api/v1/english';
const SESSION_KEY = 'ritmo:demo-session';

// ---- Estado -----------------------------------------------------------------------------------

interface EnglishState {
  practice: EnglishPractice[];
  entries: EnglishEntry[];
  classes: EnglishClass[];
  settings: EnglishSettings;
  /** Revisões feitas por dia antes de hoje (as de agora vêm dos próprios cartões). */
  reviews: Record<string, number>;
  nextId: number;
}

const key = (d: Date) => format(d, 'yyyy-MM-dd');

/** Gerador pseudoaleatório fixo, para o exemplo ser sempre o mesmo. */
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Aulas de exemplo na agenda: terças e quintas, 19h às 20h, e um evento que não é aula. */
export function englishAgendaItems(fromKey: string, toKey: string): AgendaItem[] {
  const items: AgendaItem[] = [];
  for (const day of eachDayOfInterval({ start: fromDateKey(fromKey), end: fromDateKey(toKey) })) {
    const weekday = getDay(day);
    const at = (hour: number) => new Date(day.getFullYear(), day.getMonth(), day.getDate(), hour);
    const google = (refId: string, title: string, start: Date, end: Date, location: string | null) =>
      items.push({
        id: `google:${refId}:${start.toISOString()}`,
        kind: 'google',
        refId,
        title,
        areaId: null,
        start: start.toISOString(),
        end: end.toISOString(),
        allDay: false,
        status: 'scheduled',
        recurring: true,
        conflict: false,
        recurrence: null,
        location,
        reminderMinutes: null,
      });
    if (weekday === 2 || weekday === 4) {
      google(
        `gcal-conversacao`,
        'Aula de conversação em inglês',
        at(19),
        at(20),
        'https://meet.google.com/abc-defg-hij',
      );
    }
    if (weekday === 3) {
      google('gcal-dentista', 'Dentista', at(10), at(11), 'Clínica Sorriso, sala 3');
    }
  }
  return items;
}

function createEnglishState(now = new Date()): EnglishState {
  const rand = seeded(2027);

  let nextId = 0;
  const id = (prefix: string) => `${prefix}-${++nextId}`;
  const instant = (back: number) => subDays(now, back).toISOString();

  const practice: EnglishPractice[] = [];
  const skills: [EnglishSkill, string][] = [
    ['listening', 'Podcast'],
    ['reading', 'Matéria de tecnologia'],
    ['speaking', 'Conversa em voz alta'],
    ['writing', 'Anotações'],
  ];
  for (let back = 0; back <= 83; back += 1) {
    // Os últimos 6 dias são seguidos; antes disso há folgas.
    if (back > 6 && rand() < 0.45) continue;
    const [skill, note] = skills[Math.floor(rand() * skills.length)]!;
    practice.push({
      id: id('en-practice'),
      date: key(subDays(now, back)),
      skill,
      minutes: 10 + Math.round(rand() * 7) * 5,
      note,
      createdAt: instant(back),
    });
  }

  const entry = (back: number, text: string): EnglishEntry => ({
    id: id('en-entry'),
    date: key(subDays(now, back)),
    prompt: promptOfDay(key(subDays(now, back))),
    text,
    wordCount: countWords(text),
    createdAt: instant(back),
    updatedAt: instant(back),
  });
  const entries = [
    entry(
      1,
      'Yesterday I studied Java for two hours and then I watched a video about Spring Boot. It was hard, but I understood the main idea.',
    ),
    entry(
      4,
      'My perfect weekend is simple. I wake up late, I make coffee and I code a small project. In the evening I meet my friends.',
    ),
    entry(8, 'I am proud of my first API. It has a login and a list of tasks.'),
  ];

  // As aulas das últimas semanas ficam registradas, menos as duas mais recentes.
  const past = englishAgendaItems(key(subDays(now, 30)), key(subDays(now, 1)))
    .filter((item) => item.refId === 'gcal-conversacao' && Date.parse(item.end) < now.getTime())
    .sort((a, b) => a.start.localeCompare(b.start));
  const classes: EnglishClass[] = past.slice(0, -2).map((item, index) => ({
    id: id('en-class'),
    date: key(new Date(item.start)),
    title: item.title,
    minutes: 60,
    eventRef: item.refId,
    learned:
      index % 2 === 0
        ? 'Present perfect para falar de experiências. Usamos “have been” e “have done”.'
        : 'Phrasal verbs de trabalho: carry out, set up, rely on.',
    mistakes: index % 2 === 0 ? 'Disse “I have went”; o certo é “I have gone”.' : '',
    nextSteps: 'Escrever cinco frases com as expressões novas.',
    rating: 3 + (index % 3),
    createdAt: item.start,
  }));

  const reviews: Record<string, number> = {};
  for (let back = 1; back <= 83; back += 1) {
    if (back > 7 && rand() < 0.4) continue;
    reviews[key(subDays(now, back))] = 5 + Math.round(rand() * 20);
  }

  return {
    practice,
    entries,
    classes,
    settings: { ...DEFAULT_ENGLISH_SETTINGS, targetDate: key(addDays(now, 200)) },
    reviews,
    nextId,
  };
}

let state = createEnglishState();

/** Volta aos dados de exemplo (usado nos testes). */
export function resetEnglish() {
  state = createEnglishState();
}

const newId = (prefix: string) => `${prefix}-${++state.nextId}`;

// ---- Resumo -----------------------------------------------------------------------------------

/** O que o resumo precisa de cada cartão. */
type CardLite = Pick<EnglishCard, 'intervalDays' | 'reps' | 'dueOn' | 'lastReviewedOn'>;

const entryMinutes = (e: EnglishEntry) => Math.max(1, Math.floor(e.wordCount / 20));

export function englishSummary(s: EnglishState, cards: CardLite[], date: string): EnglishSummary {
  const end = fromDateKey(date);

  const minutesByDay = new Map<string, number>();
  const add = (day: string, minutes: number) =>
    minutesByDay.set(day, (minutesByDay.get(day) ?? 0) + minutes);
  for (const p of s.practice) add(p.date, p.minutes);
  for (const c of s.classes) add(c.date, c.minutes);
  for (const e of s.entries) add(e.date, entryMinutes(e));

  // O histórico de exemplo mais as revisões feitas agora na sessão de revisão.
  const reviewsOn = (day: string) => (s.reviews[day] ?? 0) + demoCardReviewsOn(day);
  const active = (day: string) => (minutesByDay.get(day) ?? 0) > 0 || reviewsOn(day) > 0;

  // Hoje sem nada ainda não quebra a sequência: o dia não acabou.
  let streak = 0;
  let cursor = active(date) ? end : subDays(end, 1);
  while (active(key(cursor))) {
    streak += 1;
    cursor = subDays(cursor, 1);
  }

  const monday = startOfWeek(end, { weekStartsOn: 1 });
  const from = key(monday);
  const to = key(addDays(monday, 6));
  const inWeek = (day: string) => day >= from && day <= to;
  const minutesBySkill: Record<EnglishSkill, number> = {
    listening: 0,
    reading: 0,
    speaking: 0,
    writing: 0,
  };
  for (const p of s.practice) if (inWeek(p.date)) minutesBySkill[p.skill] += p.minutes;
  let classMinutes = 0;
  for (const c of s.classes) {
    if (!inWeek(c.date)) continue;
    classMinutes += c.minutes;
    minutesBySkill.speaking += c.minutes;
  }
  for (const e of s.entries) if (inWeek(e.date)) minutesBySkill.writing += entryMinutes(e);

  // "Novo" é reps 0; "dominado" é intervalo de 21 dias ou mais; o resto está aprendendo.
  const fresh = cards.filter((c) => c.reps === 0).length;
  const mastered = cards.filter((c) => c.reps > 0 && c.intervalDays >= 21).length;

  return {
    date,
    today: { reviews: reviewsOn(date), minutes: minutesByDay.get(date) ?? 0 },
    week: {
      start: from,
      minutesBySkill,
      totalMinutes: ENGLISH_SKILLS.reduce((sum, skill) => sum + minutesBySkill[skill], 0),
      goalMinutes: s.settings.weeklyGoalMinutes,
      classMinutes,
    },
    streak,
    cards: {
      total: cards.length,
      new: fresh,
      learning: cards.length - fresh - mastered,
      mastered,
      dueToday: cards.filter((c) => c.dueOn <= date).length,
    },
    days: Array.from({ length: 84 }, (_, i) => {
      const day = key(subDays(end, 83 - i));
      return { date: day, minutes: minutesByDay.get(day) ?? 0, reviews: reviewsOn(day) };
    }),
  };
}

// ---- Rotas ------------------------------------------------------------------------------------

const error = (status: number, code: string, message: string) =>
  HttpResponse.json({ error: { code, message } }, { status });

const notFound = () => error(404, 'NOT_FOUND', 'Não encontramos este item.');

const invalid = (issues: { message: string }[]) =>
  error(400, 'VALIDATION', issues[0]?.message ?? 'Dados inválidos.');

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

const noContent = () => new HttpResponse(null, { status: 204 });

/** Como a API: campos desconhecidos são rejeitados. */
const practiceBody = englishPracticeInputSchema.strict();
const entryBody = englishEntryInputSchema.strict();
const classBody = englishClassInputSchema.strict();
const settingsBody = englishSettingsInputSchema.strict();

/** `from` e `to` de 1 a 400 dias; devolve a resposta de erro quando não servem. */
function readRange(request: Request): { from: string; to: string } | Response {
  const query = new URL(request.url).searchParams;
  const from = query.get('from');
  const to = query.get('to');
  const valid = (v: string | null): v is string => !!v && /^\d{4}-\d{2}-\d{2}$/.test(v);
  if (!valid(from) || !valid(to)) return error(400, 'VALIDATION', 'Informe o período (from e to).');
  const days = Math.round((fromDateKey(to).getTime() - fromDateKey(from).getTime()) / 86_400_000) + 1;
  if (days < 1 || days > 400) return error(400, 'VALIDATION', 'Use um período de 1 a 400 dias.');
  return { from, to };
}

const byDateDesc = <T extends { date: string; createdAt: string }>(a: T, b: T) =>
  b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt);

export const englishHandlers = [
  // ---- prática
  http.get(`${PATH}/practice`, ({ request }) =>
    authorized(() => {
      const range = readRange(request);
      if (range instanceof Response) return range;
      return HttpResponse.json(
        state.practice.filter((p) => p.date >= range.from && p.date <= range.to).sort(byDateDesc),
      );
    }),
  ),
  http.post(`${PATH}/practice`, ({ request }) =>
    authorized(async () => {
      const parsed = practiceBody.safeParse(await request.json());
      if (!parsed.success) return invalid(parsed.error.issues);
      if (parsed.data.date > toDateKey(new Date())) {
        return error(400, 'VALIDATION', 'A data não pode estar no futuro.');
      }
      if (
        state.practice.filter((p) => p.date === parsed.data.date).length >=
        ENGLISH_LIMITS.practicePerDay
      ) {
        return error(409, 'LIMIT', `Você chegou a ${ENGLISH_LIMITS.practicePerDay} registros neste dia.`);
      }
      const created: EnglishPractice = {
        ...parsed.data,
        id: newId('en-practice'),
        createdAt: new Date().toISOString(),
      };
      state.practice.push(created);
      return HttpResponse.json(created, { status: 201 });
    }),
  ),
  http.put(`${PATH}/practice/:id`, ({ request, params }) =>
    authorized(async () => {
      const parsed = practiceBody.safeParse(await request.json());
      if (!parsed.success) return invalid(parsed.error.issues);
      const item = state.practice.find((p) => p.id === params.id);
      if (!item) return notFound();
      if (parsed.data.date > toDateKey(new Date())) {
        return error(400, 'VALIDATION', 'A data não pode estar no futuro.');
      }
      Object.assign(item, parsed.data);
      return HttpResponse.json(item);
    }),
  ),
  http.delete(`${PATH}/practice/:id`, ({ params }) =>
    authorized(() => {
      if (!state.practice.some((p) => p.id === params.id)) return notFound();
      state.practice = state.practice.filter((p) => p.id !== params.id);
      return noContent();
    }),
  ),

  // ---- diário de escrita
  http.get(`${PATH}/entries`, () =>
    authorized(() =>
      HttpResponse.json([...state.entries].sort(byDateDesc).slice(0, ENGLISH_LIMITS.entries)),
    ),
  ),
  http.post(`${PATH}/entries`, ({ request }) =>
    authorized(async () => {
      const parsed = entryBody.safeParse(await request.json());
      if (!parsed.success) return invalid(parsed.error.issues);
      if (state.entries.length >= ENGLISH_LIMITS.entries) {
        return error(409, 'LIMIT', `Você chegou a ${ENGLISH_LIMITS.entries} textos no diário.`);
      }
      const at = new Date().toISOString();
      const created: EnglishEntry = {
        ...parsed.data,
        id: newId('en-entry'),
        wordCount: countWords(parsed.data.text),
        createdAt: at,
        updatedAt: at,
      };
      state.entries.push(created);
      return HttpResponse.json(created, { status: 201 });
    }),
  ),
  http.put(`${PATH}/entries/:id`, ({ request, params }) =>
    authorized(async () => {
      const parsed = entryBody.safeParse(await request.json());
      if (!parsed.success) return invalid(parsed.error.issues);
      const item = state.entries.find((e) => e.id === params.id);
      if (!item) return notFound();
      Object.assign(item, parsed.data, {
        wordCount: countWords(parsed.data.text),
        updatedAt: new Date().toISOString(),
      });
      return HttpResponse.json(item);
    }),
  ),
  http.delete(`${PATH}/entries/:id`, ({ params }) =>
    authorized(() => {
      if (!state.entries.some((e) => e.id === params.id)) return notFound();
      state.entries = state.entries.filter((e) => e.id !== params.id);
      return noContent();
    }),
  ),

  // ---- registro de aulas
  http.get(`${PATH}/classes`, ({ request }) =>
    authorized(() => {
      const query = new URL(request.url).searchParams;
      if (!query.has('from') && !query.has('to')) {
        return HttpResponse.json([...state.classes].sort(byDateDesc).slice(0, 100));
      }
      const range = readRange(request);
      if (range instanceof Response) return range;
      return HttpResponse.json(
        state.classes.filter((c) => c.date >= range.from && c.date <= range.to).sort(byDateDesc),
      );
    }),
  ),
  http.post(`${PATH}/classes`, ({ request }) =>
    authorized(async () => {
      const parsed = classBody.safeParse(await request.json());
      if (!parsed.success) return invalid(parsed.error.issues);
      if (state.classes.length >= ENGLISH_LIMITS.classes) {
        return error(409, 'LIMIT', `Você chegou a ${ENGLISH_LIMITS.classes} aulas registradas.`);
      }
      const { eventRef, rating, ...rest } = parsed.data;
      if (eventRef && state.classes.some((c) => c.eventRef === eventRef && c.date === rest.date)) {
        return error(409, 'CONFLICT', 'Esta aula já foi registrada.');
      }
      const created: EnglishClass = {
        ...rest,
        eventRef: eventRef ?? null,
        rating: rating ?? null,
        id: newId('en-class'),
        createdAt: new Date().toISOString(),
      };
      state.classes.push(created);
      return HttpResponse.json(created, { status: 201 });
    }),
  ),
  http.put(`${PATH}/classes/:id`, ({ request, params }) =>
    authorized(async () => {
      const parsed = classBody.safeParse(await request.json());
      if (!parsed.success) return invalid(parsed.error.issues);
      const item = state.classes.find((c) => c.id === params.id);
      if (!item) return notFound();
      const { eventRef, rating, ...rest } = parsed.data;
      if (
        eventRef &&
        state.classes.some((c) => c.id !== item.id && c.eventRef === eventRef && c.date === rest.date)
      ) {
        return error(409, 'CONFLICT', 'Esta aula já foi registrada.');
      }
      Object.assign(item, rest, { eventRef: eventRef ?? null, rating: rating ?? null });
      return HttpResponse.json(item);
    }),
  ),
  http.delete(`${PATH}/classes/:id`, ({ params }) =>
    authorized(() => {
      if (!state.classes.some((c) => c.id === params.id)) return notFound();
      state.classes = state.classes.filter((c) => c.id !== params.id);
      return noContent();
    }),
  ),

  // ---- configurações
  http.get(`${PATH}/settings`, () => authorized(() => HttpResponse.json(state.settings))),
  http.put(`${PATH}/settings`, ({ request }) =>
    authorized(async () => {
      const parsed = settingsBody.safeParse(await request.json());
      if (!parsed.success) return invalid(parsed.error.issues);
      state.settings = parsed.data;
      return HttpResponse.json(state.settings);
    }),
  ),

  // ---- resumo
  http.get(`${PATH}/summary`, ({ request }) =>
    authorized(() => {
      const date = new URL(request.url).searchParams.get('date') ?? toDateKey(new Date());
      return HttpResponse.json(englishSummary(state, demoCards(), date));
    }),
  ),
];
