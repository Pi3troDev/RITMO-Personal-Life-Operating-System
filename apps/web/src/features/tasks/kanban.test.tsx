// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import type { Board, Task } from '@ritmo/shared';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Kanban } from './kanban';

const mocks = vi.hoisted(() => ({ mutate: vi.fn(), remove: vi.fn() }));

vi.mock('./api', () => ({
  useUpdateTask: () => ({ mutate: mocks.mutate }),
  useDeleteTask: () => ({ mutateAsync: mocks.remove }),
}));
vi.mock('@/features/areas/api', () => ({ useAreaMap: () => new Map() }));
vi.mock('@/features/projects/api', () => ({ useProjects: () => ({ data: [] }) }));
vi.mock('@/features/goals/api', () => ({ useGoals: () => ({ data: [] }) }));

const board: Board = {
  id: 'b',
  name: 'Quadro',
  isDefault: true,
  columns: [
    { id: 'todo', boardId: 'b', name: 'A fazer', statusCategory: 'todo', position: 0 },
    { id: 'done', boardId: 'b', name: 'Concluído', statusCategory: 'done', position: 1 },
  ],
};

const task: Task = {
  id: 't1',
  title: 'Pagar a fatura',
  description: null,
  status: 'todo',
  priority: 'urgent',
  areaId: null,
  projectId: null,
  goalId: null,
  boardId: 'b',
  columnId: 'todo',
  position: 1,
  dueDate: '2020-01-02',
  scheduledStart: null,
  estimateMinutes: 90,
  spentMinutes: 0,
  tags: ['casa'],
  checklist: [
    { id: 'c1', title: 'a', done: true },
    { id: 'c2', title: 'b', done: false },
  ],
  recurrence: null,
  notes: null,
  completedAt: null,
  createdAt: '2026-12-01T10:00:00Z',
  updatedAt: '2026-12-01T10:00:00Z',
};

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('Kanban', () => {
  it('shows each column with its count, and an invitation when it is empty', () => {
    render(<Kanban board={board} tasks={[task]} />);
    const todo = screen.getByRole('region', { name: 'A fazer' });
    expect(within(todo).getByText('1 atrasada')).toBeInTheDocument();
    expect(within(todo).getByText('tarefa', { exact: false, selector: '.sr-only' })).toBeInTheDocument();
    const done = screen.getByRole('region', { name: 'Concluído' });
    expect(within(done).getByText('Solte um cartão aqui')).toBeInTheDocument();
  });

  it('writes priority, delay, estimate, checklist and tags on the card', () => {
    render(<Kanban board={board} tasks={[task]} />);
    const card = screen.getByRole('article');
    expect(card).toHaveTextContent('Urgente');
    expect(card).toHaveTextContent('Atrasada');
    expect(card).toHaveTextContent('1h 30min');
    expect(card).toHaveTextContent('1/2');
    expect(card).toHaveTextContent('#casa');
  });

  it('moves a card through its menu using only the keyboard', async () => {
    const user = userEvent.setup();
    render(<Kanban board={board} tasks={[task]} />);
    screen.getByRole('button', { name: 'Ações: Pagar a fatura' }).focus();
    await user.keyboard('{Enter}');
    const item = await screen.findByRole('menuitem', { name: 'Mover para Concluído' });
    await waitFor(() => expect(item).toHaveFocus());
    await user.keyboard('{Enter}');
    expect(mocks.mutate).toHaveBeenCalledWith({ id: 't1', columnId: 'done' }, expect.anything());
  });

  it('deletes a task only after confirming', async () => {
    const user = userEvent.setup();
    render(<Kanban board={board} tasks={[task]} />);
    await user.click(screen.getByRole('button', { name: 'Ações: Pagar a fatura' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Excluir tarefa' }));
    expect(screen.getByRole('dialog')).toHaveTextContent('Não dá para desfazer');
    expect(mocks.remove).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Excluir' }));
    expect(mocks.remove).toHaveBeenCalledWith('t1');
  });

  it('clears the finished column at once, after confirming', async () => {
    const user = userEvent.setup();
    const finished = (id: string): Task => ({ ...task, id, title: id, columnId: 'done', status: 'done' });
    render(<Kanban board={board} tasks={[finished('a'), finished('b')]} />);

    await user.click(screen.getByRole('button', { name: 'Limpar concluídas' }));
    expect(screen.getByRole('dialog')).toHaveTextContent('Excluir 2 tarefas?');
    await user.click(screen.getByRole('button', { name: 'Excluir' }));

    expect(mocks.remove.mock.calls).toEqual([['a'], ['b']]);
  });

  it('keeps a labelled drag handle with instructions in Portuguese', () => {
    render(<Kanban board={board} tasks={[task]} />);
    const handle = screen.getByRole('button', { name: 'Arrastar: Pagar a fatura' });
    expect(handle).toHaveAccessibleDescription(/pressione espaço/);
  });
});
