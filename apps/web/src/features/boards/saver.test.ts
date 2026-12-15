import type { DevBoardDocument } from '@ritmo/shared';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/lib/api-error';
import { createNode } from './convert';
import { createSaver, type SaverPayload, type SaveStatus } from './saver';

const empty: DevBoardDocument = { nodes: [], edges: [] };
const one: DevBoardDocument = { nodes: [createNode('box', { x: 0, y: 0 })], edges: [] };

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

function setup(save = vi.fn(async (p: SaverPayload) => ({ version: p.version + 1 }))) {
  const seen: SaveStatus[] = [];
  const saver = createSaver({
    initial: { name: 'Q', document: empty, version: 1 },
    save,
    onChange: (state) => seen.push(state.status),
    delay: 500,
  });
  return { saver, save, seen };
}

describe('salvamento automático', () => {
  it('espera a pessoa parar, salva uma vez e usa a versão nova na próxima', async () => {
    const { saver, save, seen } = setup();
    saver.update({ name: 'Q', document: one });
    await vi.advanceTimersByTimeAsync(400);
    saver.update({ name: 'Q2', document: one });
    expect(save).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(500);
    expect(save).toHaveBeenCalledTimes(1);
    expect(save.mock.calls[0]![0]).toMatchObject({ name: 'Q2', version: 1 });
    expect(seen).toEqual(['pending', 'saving', 'saved']);

    saver.update({ name: 'Q3', document: one });
    await vi.advanceTimersByTimeAsync(500);
    expect(save.mock.calls[1]![0]).toMatchObject({ version: 2 });
  });

  it('não salva o que voltou a ser igual ao que já está salvo', async () => {
    const { saver, save } = setup();
    saver.update({ name: 'Q', document: one });
    saver.update({ name: 'Q', document: empty });
    await vi.advanceTimersByTimeAsync(1000);
    expect(save).not.toHaveBeenCalled();
    expect(saver.getState().status).toBe('saved');
  });

  it('manda um pedido por vez', async () => {
    let finish: (value: { version: number }) => void = () => {};
    const save = vi.fn((_: SaverPayload) => new Promise<{ version: number }>((r) => (finish = r)));
    const { saver } = setup(save);
    saver.update({ name: 'a', document: empty });
    await vi.advanceTimersByTimeAsync(500);
    saver.update({ name: 'b', document: empty });
    await vi.advanceTimersByTimeAsync(500);
    expect(save).toHaveBeenCalledTimes(1);
    finish({ version: 2 });
    await vi.advanceTimersByTimeAsync(0);
    expect(save).toHaveBeenCalledTimes(2);
    expect(save.mock.calls[1]![0]).toMatchObject({ name: 'b', version: 2 });
    finish({ version: 3 });
    await vi.advanceTimersByTimeAsync(0);
    expect(saver.getState().status).toBe('saved');
  });

  it('no 409 para de salvar até a pessoa escolher', async () => {
    const save = vi.fn(async (p: SaverPayload) => {
      if (p.version === 1) throw new ApiError(409, 'CONFLICT', 'outra aba');
      return { version: p.version + 1 };
    });
    const { saver } = setup(save);
    saver.update({ name: 'minha', document: one });
    await vi.advanceTimersByTimeAsync(500);
    expect(saver.getState().status).toBe('conflict');

    saver.update({ name: 'minha 2', document: one });
    await vi.advanceTimersByTimeAsync(2000);
    await saver.flush();
    expect(save).toHaveBeenCalledTimes(1);

    await saver.overwrite(7);
    expect(save.mock.calls[1]![0]).toMatchObject({ name: 'minha 2', version: 7 });
    expect(saver.getState().status).toBe('saved');
    expect(saver.isDirty()).toBe(false);
  });

  it('em outro erro guarda o que falta e tenta de novo quando pedido', async () => {
    const save = vi
      .fn(async (p: SaverPayload) => ({ version: p.version + 1 }))
      .mockRejectedValueOnce(new ApiError(0, 'NETWORK', 'sem rede'));
    const { saver } = setup(save);
    saver.update({ name: 'x', document: empty });
    await saver.flush();
    expect(saver.getState().status).toBe('error');
    expect(saver.isDirty()).toBe(true);
    await saver.flush();
    expect(saver.getState().status).toBe('saved');
  });
});
