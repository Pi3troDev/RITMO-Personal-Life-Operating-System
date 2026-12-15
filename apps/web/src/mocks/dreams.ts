/**
 * Mural dos Sonhos no modo demonstração: dados de exemplo e as contas que a API faz (progresso e
 * sonho do dia). As fotos são degradês desenhados em SVG; nada vem da internet. Rotas em
 * `handlers.ts`.
 */
import type { Dream } from '@ritmo/shared';
import { addMonths, differenceInCalendarDays, format, subDays } from 'date-fns';
import { fromDateKey } from '@/lib/dates';

/** O que se guarda do sonho; o progresso e a imagem são calculados na leitura. */
export type DreamRecord = Omit<Dream, 'progress' | 'hasImage' | 'imageVersion'>;

export interface DreamDb {
  dreams: DreamRecord[];
  /** As fotos ficam só na memória do navegador e somem ao recarregar. */
  dreamImages: Map<string, DreamImage>;
}

/**
 * As fotos de exemplo são o texto do SVG, não um `Blob`: nos testes com Node 22 a resposta simulada
 * não aceita o `Blob` do jsdom. A foto escolhida no navegador continua sendo um `Blob`.
 */
export interface DreamImage {
  body: string | Blob;
  type: string;
  version: number;
}

/** `goalProgress`: o progresso do objetivo ligado, ou `null` sem objetivo. */
export function dreamView(db: DreamDb, dream: DreamRecord, goalProgress: number | null): Dream {
  const image = db.dreamImages.get(dream.id);
  return {
    ...dream,
    progress: dream.achievedAt ? 100 : (goalProgress ?? dream.manualProgress),
    hasImage: image !== undefined,
    imageVersion: image?.version ?? null,
  };
}

/** Um sonho por realizar, o mesmo o dia todo, revezando entre os dias. */
export function dreamOfDay(db: DreamDb, date: string): DreamRecord | undefined {
  const open = db.dreams.filter((d) => !d.achievedAt);
  if (open.length === 0) return undefined;
  const day = differenceInCalendarDays(fromDateKey(date), new Date(2026, 0, 1));
  return open[((day % open.length) + open.length) % open.length];
}

/** Uma paisagem simples: céu em degradê, um sol e duas serras. */
function landscape(sky: string, horizon: string, land: string): DreamImage {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="1200" viewBox="0 0 900 1200">
<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky}"/><stop offset="1" stop-color="${horizon}"/></linearGradient></defs>
<rect width="900" height="1200" fill="url(#s)"/>
<circle cx="640" cy="380" r="120" fill="#fff" fill-opacity=".75"/>
<path d="M0 880 240 560 470 820 660 640 900 900V1200H0Z" fill="${land}" fill-opacity=".65"/>
<path d="M0 1000 300 780 560 1000 760 860 900 960V1200H0Z" fill="${land}"/>
</svg>`;
  return { body: svg, type: 'image/svg+xml', version: 1 };
}

export function createDreamData(now: Date): DreamDb {
  const instant = (daysAgo: number) => subDays(now, daysAgo).toISOString();
  const inMonths = (months: number) => format(addMonths(now, months), 'yyyy-MM-dd');

  const dream = (
    id: string,
    title: string,
    why: string,
    extra: Partial<DreamRecord> = {},
  ): DreamRecord => ({
    id,
    title,
    why,
    targetDate: null,
    goalId: null,
    manualProgress: 0,
    achievedAt: null,
    createdAt: instant(60),
    ...extra,
  });

  return {
    dreams: [
      dream(
        'dream-japan',
        'Ver as cerejeiras no Japão',
        'Conversar, me perder pelas ruas e voltar com histórias.',
        { targetDate: inMonths(14), goalId: 'goal-english' },
      ),
      dream(
        'dream-home',
        'Ter um cantinho só meu',
        'Um lugar calmo para estudar, receber quem eu amo e descansar.',
        { targetDate: inMonths(24), goalId: 'goal-reserve', createdAt: instant(50) },
      ),
      dream(
        'dream-dev',
        'Trabalhar como desenvolvedor',
        'Viver de construir coisas que ajudam as pessoas.',
        { targetDate: inMonths(8), manualProgress: 45, createdAt: instant(40) },
      ),
      dream(
        'dream-sea',
        'Levar a família para ver o mar',
        'Ver a cara de cada um na primeira onda.',
        { achievedAt: instant(12), manualProgress: 80, createdAt: instant(30) },
      ),
    ],
    dreamImages: new Map([
      ['dream-japan', landscape('#f7a8c4', '#fde2cf', '#8a4a6b')],
      ['dream-home', landscape('#4f8fd6', '#cbe6f7', '#2f6b4f')],
      ['dream-dev', landscape('#2b2356', '#b46ad6', '#171233')],
      ['dream-sea', landscape('#ff9a56', '#ffd98a', '#13718f')],
    ]),
  };
}
