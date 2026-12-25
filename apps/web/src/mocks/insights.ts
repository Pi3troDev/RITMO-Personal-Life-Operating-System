/**
 * Insights no modo demonstração: um exemplo fixo no formato da API. As contas de verdade ficam no
 * servidor; repeti-las aqui só duplicaria as regras.
 */
import type { Insights } from '@ritmo/shared';
import { format } from 'date-fns';
import { delay, http, HttpResponse } from 'msw';

const SESSION_KEY = 'ritmo:demo-session';

const bar = (label: string, value: number, display = String(value)) => ({ label, value, display });

export function demoInsights(): Insights {
  return {
    generatedOn: format(new Date(), 'yyyy-MM-dd'),
    patterns: [
      {
        kind: 'weekday_tasks',
        title: 'Dia da semana das conclusões',
        statement: 'O dia com mais tarefas concluídas foi terça-feira: 14 de 52.',
        details: [],
        sample: '52 tarefas concluídas em 38 dias, nas últimas 12 semanas.',
        chart: [
          bar('Seg', 9),
          bar('Ter', 14),
          bar('Qua', 8),
          bar('Qui', 10),
          bar('Sex', 7),
          bar('Sáb', 3),
          bar('Dom', 1),
        ],
        link: '/tarefas',
      },
      {
        kind: 'sleep_mood',
        title: 'Sono e humor',
        statement: 'Nos dias de humor bom ou ótimo, o sono registrado foi mais longo que nos demais.',
        details: [],
        sample: '21 dias com sono e humor nos últimos 90 (13 e 8). É uma coincidência, não uma causa.',
        chart: [bar('Humor bom ou ótimo', 440, '7h20'), bar('Outro humor', 405, '6h45')],
        link: '/saude',
      },
      {
        kind: 'category_spending',
        title: 'Gastos por categoria',
        statement: 'Alimentação: R$ 620,00 neste mês, R$ 480,00 no anterior (aumentou).',
        details: ['Lazer: R$ 90,00 neste mês, R$ 160,00 no anterior (diminuiu).'],
        sample: '18 despesas neste mês até o dia 20 e 21 no anterior até o dia 20.',
        chart: [],
        link: '/financas',
      },
    ],
    pending: [
      {
        kind: 'study_rhythm',
        title: 'Ritmo de estudo',
        hint: 'Registre estudo em 3 dias em cada período de 4 semanas.',
        have: 4,
        need: 6,
        link: '/estudos',
      },
    ],
  };
}

export const insightsHandlers = [
  http.get('/api/v1/insights', async () => {
    await delay(150);
    let signedIn = false;
    try {
      signedIn = localStorage.getItem(SESSION_KEY) === '1';
    } catch {
      /* sem armazenamento, sem sessão */
    }
    if (!signedIn) {
      return HttpResponse.json(
        { error: { code: 'unauthorized', message: 'Sessão expirada.' } },
        { status: 401 },
      );
    }
    return HttpResponse.json(demoInsights());
  }),
];
