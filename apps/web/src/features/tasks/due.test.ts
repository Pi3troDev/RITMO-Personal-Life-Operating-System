import { describe, expect, it } from 'vitest';
import { dueLabel, dueState } from './due';

const today = '2026-12-10';

describe('dueState', () => {
  it('separates overdue, today and upcoming for open tasks', () => {
    expect(dueState({ dueDate: '2026-12-09', status: 'todo' }, today)).toBe('overdue');
    expect(dueState({ dueDate: today, status: 'in_progress' }, today)).toBe('today');
    expect(dueState({ dueDate: '2026-12-11', status: 'backlog' }, today)).toBe('upcoming');
    expect(dueState({ dueDate: null, status: 'todo' }, today)).toBeNull();
  });

  it('never marks a finished task as overdue', () => {
    expect(dueState({ dueDate: '2026-12-01', status: 'done' }, today)).toBe('done');
  });

  it('says in words that a date is overdue', () => {
    expect(dueLabel('2020-03-05', 'overdue')).toMatch(/^Atrasada · 5 mar/);
  });
});
