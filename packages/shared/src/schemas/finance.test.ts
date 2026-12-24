import { describe, expect, it } from 'vitest';
import { centsToInput, parseMoneyToCents, transactionInputSchema } from './finance';

describe('valores digitados', () => {
  it('vira centavos inteiros, sem passar por número quebrado', () => {
    expect(parseMoneyToCents('1.234,56')).toBe(123456);
    expect(parseMoneyToCents('R$ 0,29')).toBe(29);
    expect(parseMoneyToCents('1234.5')).toBe(123450);
    expect(parseMoneyToCents('10')).toBe(1000);
    // 1.000 é mil, não um real.
    expect(parseMoneyToCents('1.000')).toBe(100000);
    expect(parseMoneyToCents('-50,00')).toBe(-5000);
  });

  it('recusa o que não é um valor', () => {
    for (const text of ['', 'abc', '1,234', '1,2,3', '12.34.5', '10-', '1000000000,01']) {
      expect(parseMoneyToCents(text)).toBeNull();
    }
  });

  it('volta para o campo do mesmo jeito', () => {
    expect(centsToInput(5)).toBe('0,05');
    expect(centsToInput(123456)).toBe('1234,56');
    expect(centsToInput(-29)).toBe('-0,29');
  });
});

describe('lançamento', () => {
  const base = { description: 'x', amountCents: 1, date: '2026-12-16', accountId: 'a' };

  it('transferência pede um destino diferente da origem', () => {
    expect(transactionInputSchema.safeParse({ ...base, type: 'transfer' }).success).toBe(false);
    expect(
      transactionInputSchema.safeParse({ ...base, type: 'transfer', toAccountId: 'a' }).success,
    ).toBe(false);
    expect(
      transactionInputSchema.safeParse({ ...base, type: 'transfer', toAccountId: 'b' }).success,
    ).toBe(true);
  });

  it('não aceita centavo quebrado', () => {
    expect(
      transactionInputSchema.safeParse({ ...base, type: 'expense', amountCents: 10.5 }).success,
    ).toBe(false);
  });
});
