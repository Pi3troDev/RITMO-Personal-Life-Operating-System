import type { PortfolioSettings } from '@ritmo/shared';
import { http, HttpResponse } from 'msw';

/** Na demonstração o portfólio fica só na memória. */
let saved: PortfolioSettings | null = null;

export const portfolioHandlers = [
  http.get('*/api/v1/dev/portfolio', () =>
    saved ? HttpResponse.json(saved) : new HttpResponse(null, { status: 204 }),
  ),
  http.put('*/api/v1/dev/portfolio', async ({ request }) => {
    saved = (await request.json()) as PortfolioSettings;
    return HttpResponse.json(saved);
  }),
];
