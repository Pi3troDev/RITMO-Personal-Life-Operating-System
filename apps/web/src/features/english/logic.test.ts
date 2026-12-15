import type { AgendaItem, EnglishClass, EnglishPractice, EnglishSummaryDay } from '@ritmo/shared';
import { describe, expect, it } from 'vitest';
import {
  activityLevel,
  agendaRange,
  cardKindOf,
  checkPractice,
  classDateOf,
  classEvents,
  classWhen,
  countWords,
  countdownText,
  describeDay,
  eventMinutes,
  eventRefOf,
  groupPracticeByDay,
  isRegistered,
  levelSteps,
  matchesKeywords,
  normalizeText,
  parseKeywords,
  parseNewWords,
  reachedTarget,
  safeUrl,
  skillBarPercent,
  splitClasses,
  targetDateText,
} from './logic';
import { WRITING_PROMPTS, promptOfDay } from './prompts';

function item(extra: Partial<AgendaItem> = {}): AgendaItem {
  return {
    id: 'google:abc:2026-12-15T22:00:00.000Z',
    kind: 'google',
    refId: 'abc',
    title: 'Aula de Inglês',
    areaId: null,
    start: '2026-12-15T22:00:00.000Z',
    end: '2026-12-15T23:00:00.000Z',
    allDay: false,
    status: 'scheduled',
    recurring: false,
    conflict: false,
    recurrence: null,
    location: null,
    reminderMinutes: null,
    ...extra,
  };
}

function registered(extra: Partial<EnglishClass> = {}): EnglishClass {
  return {
    id: 'c1',
    date: classDateOf(item()),
    title: 'Aula',
    minutes: 60,
    eventRef: 'abc',
    learned: '',
    mistakes: '',
    nextSteps: '',
    rating: null,
    createdAt: '2026-12-15T23:30:00.000Z',
    ...extra,
  };
}

describe('assuntos do diário', () => {
  it('são 40 perguntas diferentes', () => {
    expect(WRITING_PROMPTS).toHaveLength(40);
    expect(new Set(WRITING_PROMPTS).size).toBe(40);
  });

  it('o assunto é estável no dia e muda no dia seguinte', () => {
    expect(promptOfDay('2026-12-15')).toBe(promptOfDay('2026-12-15'));
    expect(promptOfDay('2026-12-16')).not.toBe(promptOfDay('2026-12-15'));
  });

  it('passa pelos 40 assuntos em 40 dias seguidos e depois repete', () => {
    const day = (offset: number) =>
      new Date(Date.UTC(2027, 0, 1 + offset)).toISOString().slice(0, 10);
    const seen = new Set(Array.from({ length: 40 }, (_, i) => promptOfDay(day(i))));
    expect(seen.size).toBe(40);
    expect(promptOfDay(day(0))).toBe(promptOfDay(day(40)));
  });
});

describe('texto', () => {
  it('normaliza acentos e caixa', () => {
    expect(normalizeText('  Conversação INGLÊS ')).toBe('conversacao ingles');
  });

  it('conta palavras separadas por espaço', () => {
    expect(countWords('')).toBe(0);
    expect(countWords('   ')).toBe(0);
    expect(countWords('I like\ncoffee   a lot')).toBe(5);
  });

  it('só aceita links http e https', () => {
    expect(safeUrl('https://meet.google.com/abc')).toBe('https://meet.google.com/abc');
    expect(safeUrl('http://exemplo.com')).toBe('http://exemplo.com/');
    expect(safeUrl('javascript:alert(1)')).toBeNull();
    expect(safeUrl('ftp://servidor/arquivo')).toBeNull();
    expect(safeUrl('Sala 3, Clínica Sorriso')).toBeNull();
    expect(safeUrl(null)).toBeNull();
  });
});

describe('aulas da agenda', () => {
  it('acha as palavras sem diferenciar maiúsculas nem acentos', () => {
    const words = ['inglês', 'english'];
    expect(matchesKeywords('Aula de INGLES', words)).toBe(true);
    expect(matchesKeywords('English conversation', words)).toBe(true);
    expect(matchesKeywords('Dentista', words)).toBe(false);
    expect(matchesKeywords('Qualquer coisa', [])).toBe(false);
    expect(matchesKeywords('Qualquer coisa', ['  '])).toBe(false);
  });

  it('só considera eventos do Google com horário e não cancelados', () => {
    const items = [
      item({ refId: 'a' }),
      item({ refId: 'b', kind: 'event' }),
      item({ refId: 'c', allDay: true }),
      item({ refId: 'd', status: 'cancelled' }),
      item({ refId: 'e', title: 'Dentista' }),
      item({ refId: 'f', start: '2026-12-14T22:00:00.000Z' }),
    ];
    expect(classEvents(items, ['inglês']).map((i) => i.refId)).toEqual(['f', 'a']);
  });

  it('separa o que vem do que falta registrar', () => {
    const past = item({ refId: 'past', start: '2026-12-10T22:00:00.000Z', end: '2026-12-10T23:00:00.000Z' });
    const done = item({ refId: 'done', start: '2026-12-11T22:00:00.000Z', end: '2026-12-11T23:00:00.000Z' });
    const later = item({ refId: 'later', start: '2026-12-20T22:00:00.000Z', end: '2026-12-20T23:00:00.000Z' });
    const going = item({ refId: 'going', start: '2026-12-15T12:00:00.000Z', end: '2026-12-15T14:00:00.000Z' });
    const classes = [registered({ eventRef: 'done', date: classDateOf(done) })];
    const now = new Date('2026-12-15T13:00:00.000Z');

    const { upcoming, toRegister } = splitClasses([past, done, going, later], classes, now);
    expect(upcoming.map((i) => i.refId)).toEqual(['going', 'later']);
    expect(toRegister.map((i) => i.refId)).toEqual(['past']);
  });

  it('a mesma aula em outro dia (série) ainda não foi registrada', () => {
    const a = item({ refId: 'serie', start: '2026-12-08T22:00:00.000Z', end: '2026-12-08T23:00:00.000Z' });
    const b = item({ refId: 'serie', start: '2026-12-15T22:00:00.000Z', end: '2026-12-15T23:00:00.000Z' });
    const classes = [registered({ eventRef: 'serie', date: classDateOf(a) })];
    expect(isRegistered(a, classes)).toBe(true);
    expect(isRegistered(b, classes)).toBe(false);
  });

  it('calcula minutos dentro do que o servidor aceita e limita a referência', () => {
    expect(eventMinutes(item())).toBe(60);
    expect(eventMinutes(item({ end: '2026-12-15T22:00:10.000Z' }))).toBe(1);
    expect(eventMinutes(item({ end: '2026-12-16T22:00:00.000Z' }))).toBe(300);
    expect(eventRefOf(item({ refId: 'x'.repeat(200) }))).toHaveLength(120);
  });

  it('lê 30 dias para trás e para a frente (dentro dos 62 que a API aceita)', () => {
    expect(agendaRange('2026-12-15')).toEqual({ from: '2026-11-15', to: '2027-01-14' });
  });

  it('descreve quando a aula acontece', () => {
    expect(classWhen(item())).toMatch(/\d{2}:\d{2} às \d{2}:\d{2}$/);
  });

  it('conta o tempo até a aula', () => {
    const now = new Date(2026, 11, 15, 12, 0, 0);
    const at = (h: number, m: number, day = 15) => new Date(2026, 11, day, h, m, 0);
    expect(countdownText(at(12, 0), now)).toBe('Começa agora');
    expect(countdownText(at(12, 45), now)).toBe('Começa em 45 min');
    expect(countdownText(at(15, 10), now)).toBe('Começa em 3 h 10 min');
    expect(countdownText(at(14, 0), now)).toBe('Começa em 2 h');
    expect(countdownText(at(12, 30, 16), now)).toBe('Começa amanhã');
    expect(countdownText(at(19, 0, 18), now)).toBe('Começa em 3 dias');
  });
});

describe('palavras novas da aula', () => {
  it('lê uma por linha no formato palavra - significado', () => {
    const { words, invalidLines } = parseNewWords('rely on - confiar em\n\n  check-in - registro de entrada  \n');
    expect(invalidLines).toEqual([]);
    expect(words).toEqual([
      { term: 'rely on', meaning: 'confiar em' },
      { term: 'check-in', meaning: 'registro de entrada' },
    ]);
  });

  it('aceita travessão e mantém hífens dentro da palavra e do significado', () => {
    const { words } = parseNewWords('well-known — conhecido - famoso');
    expect(words).toEqual([{ term: 'well-known', meaning: 'conhecido - famoso' }]);
  });

  it('aponta as linhas fora do formato e ignora repetidas', () => {
    const { words, invalidLines } = parseNewWords('apple - maçã\nsem separador\nAPPLE - outra\nbanana -\n- sem palavra');
    expect(words).toEqual([{ term: 'apple', meaning: 'maçã' }]);
    expect(invalidLines).toEqual([2, 4, 5]);
  });

  it('recusa palavra ou significado grandes demais', () => {
    expect(parseNewWords(`${'a'.repeat(201)} - x`).invalidLines).toEqual([1]);
    expect(parseNewWords(`x - ${'b'.repeat(501)}`).invalidLines).toEqual([1]);
  });

  it('uma palavra vira word e várias viram phrase', () => {
    expect(cardKindOf('latency')).toBe('word');
    expect(cardKindOf('rely on')).toBe('phrase');
  });

  it('separa as palavras das configurações por vírgula, sem repetir', () => {
    expect(parseKeywords('inglês, English,,  ingles ,conversação\nenglish')).toEqual([
      'inglês',
      'English',
      'conversação',
    ]);
    expect(parseKeywords('   ')).toEqual([]);
  });
});

describe('painel', () => {
  it('mede a habilidade contra a meta, ou contra a maior quando não há meta', () => {
    expect(skillBarPercent(30, 150, 60)).toBe(20);
    expect(skillBarPercent(300, 150, 300)).toBe(100);
    expect(skillBarPercent(20, null, 40)).toBe(50);
    expect(skillBarPercent(0, null, 0)).toBe(0);
    expect(skillBarPercent(10, 0, 40)).toBe(25);
  });

  it('dá o nível do mapa pelos minutos e pelas revisões', () => {
    const day = (minutes: number, reviews: number): EnglishSummaryDay => ({ date: '2026-12-15', minutes, reviews });
    expect(activityLevel(day(0, 0))).toBe(0);
    expect(activityLevel(day(20, 0))).toBe(1);
    expect(activityLevel(day(45, 0))).toBe(2);
    expect(activityLevel(day(90, 0))).toBe(3);
    expect(activityLevel(day(200, 0))).toBe(4);
    expect(activityLevel(day(0, 3))).toBe(1);
    expect(activityLevel(day(0, 40))).toBe(3);
    expect(activityLevel(day(10, 100))).toBe(4);
  });

  it('descreve o dia do mapa', () => {
    expect(describeDay({ date: '2026-12-15', minutes: 0, reviews: 0 })).toBe('15 de dezembro: sem prática registrada');
    expect(describeDay({ date: '2026-12-15', minutes: 25, reviews: 1 })).toBe('15 de dezembro: 25min e 1 revisão');
    expect(describeDay({ date: '2026-12-15', minutes: 0, reviews: 8 })).toBe('15 de dezembro: 8 revisões');
  });

  it('monta a jornada de nível', () => {
    const steps = levelSteps('a2', 'b2');
    expect(steps.map((s) => s.state)).toEqual(['done', 'current', 'path', 'path', 'beyond', 'beyond']);
    expect(steps.find((s) => s.isTarget)?.level).toBe('b2');
    expect(reachedTarget('a2', 'b2')).toBe(false);
    expect(reachedTarget('b2', 'b2')).toBe(true);
    expect(reachedTarget('c1', 'b2')).toBe(true);
  });

  it('fala da data alvo sem dar bronca', () => {
    expect(targetDateText(null, '2026-12-15')).toMatch(/Sem data alvo/);
    expect(targetDateText('2026-12-16', '2026-12-15')).toMatch(/faltam 1 dia$/);
    expect(targetDateText('2027-01-14', '2026-12-15')).toMatch(/faltam 30 dias$/);
    expect(targetDateText('2026-12-15', '2026-12-15')).toMatch(/o prazo é hoje$/);
    expect(targetDateText('2026-12-10', '2026-12-15')).toMatch(/o prazo passou há 5 dias$/);
  });
});

describe('prática', () => {
  const practice = (id: string, date: string, minutes: number): EnglishPractice => ({
    id,
    date,
    skill: 'listening',
    minutes,
    note: '',
    createdAt: '2026-12-15T10:00:00.000Z',
  });

  it('agrupa por dia, do mais recente para o mais antigo, somando os minutos', () => {
    const days = groupPracticeByDay([
      practice('1', '2026-12-13', 10),
      practice('2', '2026-12-15', 20),
      practice('3', '2026-12-15', 5),
    ]);
    expect(days.map((d) => [d.date, d.minutes, d.items.length])).toEqual([
      ['2026-12-15', 25, 2],
      ['2026-12-13', 10, 1],
    ]);
  });

  it('confere o formulário de prática', () => {
    const base = { date: '2026-12-15', skill: 'speaking' as const, minutes: '20', note: ' ', today: '2026-12-15' };
    expect(checkPractice({ ...base, skill: null })).toEqual({ error: 'Escolha a habilidade que você praticou.' });
    expect(checkPractice({ ...base, minutes: '' })).toHaveProperty('error');
    expect(checkPractice({ ...base, minutes: '0' })).toEqual({ error: 'Informe pelo menos 1 minuto' });
    expect(checkPractice({ ...base, minutes: '601' })).toHaveProperty('error');
    expect(checkPractice({ ...base, date: '2026-12-16' })).toEqual({ error: 'A data não pode estar no futuro.' });
    expect(checkPractice(base)).toEqual({
      input: { date: '2026-12-15', skill: 'speaking', minutes: 20, note: '' },
    });
  });
});
