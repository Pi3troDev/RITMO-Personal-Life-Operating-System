import { describe, expect, it } from 'vitest';
import { elapsed } from './duration';

describe('tempo decorrido', () => {
  const start = '2026-12-20T10:00:00Z';

  it('mostra dias, horas e minutos sem zeros à esquerda', () => {
    expect(elapsed(start, '2026-12-20T10:05:00Z')).toBe('5 min');
    expect(elapsed(start, '2026-12-20T12:00:00Z')).toBe('2 h 0 min');
    expect(elapsed(start, '2026-12-22T11:30:00Z')).toBe('2 d 1 h 30 min');
  });

  it('nunca fica negativo', () => {
    expect(elapsed(start, '2026-12-19T10:00:00Z')).toBe('0 min');
  });
});
