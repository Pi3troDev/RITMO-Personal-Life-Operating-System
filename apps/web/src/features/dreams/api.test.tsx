// @vitest-environment jsdom
/**
 * Os ganchos de dados contra a API simulada do modo demonstração: confirma que as duas pontas
 * falam o mesmo contrato (o cliente valida as respostas e a simulação recusa campos a mais).
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, renderHook, waitFor } from '@testing-library/react';
import { setupServer } from 'msw/node';
import type { ReactNode } from 'react';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { useLogout } from '@/features/auth/api';
import { todayKey } from '@/lib/dates';
import { api, ApiError } from '@/lib/http';
import { handlers } from '@/mocks/handlers';
import {
  toDreamInput,
  useDeleteDream,
  useDreamImage,
  useDreamOfDay,
  useDreams,
  useSaveDream,
} from './api';

const server = setupServer(...handlers);

beforeAll(() => {
  localStorage.setItem('ritmo:demo-session', '1');
  server.listen({ onUnhandledFrame: 'error' });
});
afterEach(cleanup);
afterAll(() => {
  server.close();
  localStorage.clear();
});

describe('Sonhos no modo demonstração', () => {
  it('segue o contrato do começo ao fim', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
    const { result } = renderHook(
      () => ({
        list: useDreams(),
        today: useDreamOfDay(todayKey()),
        image: useDreamImage({ id: 'dream-japan', hasImage: true, imageVersion: 1 }),
        save: useSaveDream(),
        remove: useDeleteDream(),
        logout: useLogout(),
      }),
      { wrapper },
    );
    await waitFor(() => expect(result.current.list.data).toHaveLength(4));
    await waitFor(() => expect(result.current.today.data).not.toBeUndefined());
    await waitFor(() => expect(result.current.image.data?.type).toBe('image/svg+xml'));

    const list = result.current.list.data!;
    expect(result.current.today.data!.achievedAt).toBeNull();
    // Com objetivo, o progresso é o dele; realizado é sempre 100.
    expect(list.find((d) => d.id === 'dream-japan')).toMatchObject({
      progress: 50,
      hasImage: true,
    });
    expect(list.find((d) => d.id === 'dream-sea')).toMatchObject({ progress: 100 });

    const { dream } = await result.current.save.mutateAsync({
      input: { title: 'Aurora boreal', why: '', manualProgress: 20, achieved: false },
    });
    expect(dream).toMatchObject({ progress: 20, hasImage: false, imageVersion: null });
    await waitFor(() => expect(result.current.list.data).toHaveLength(5));

    const achieved = await result.current.save.mutateAsync({
      id: dream.id,
      input: { ...toDreamInput(dream), achieved: true },
    });
    expect(achieved.dream).toMatchObject({ progress: 100, manualProgress: 20 });
    expect(achieved.dream.achievedAt).not.toBeNull();

    await result.current.remove.mutateAsync(dream.id);
    await waitFor(() => expect(result.current.list.data).toHaveLength(4));
    await expect(api.blob(`/dreams/${dream.id}/image`)).rejects.toMatchObject({ status: 404 });

    // Sair apaga as fotos da memória.
    expect(client.getQueryCache().findAll({ queryKey: ['dream-image'] })).not.toHaveLength(0);
    await result.current.logout.mutateAsync();
    expect(
      client
        .getQueryCache()
        .findAll({ queryKey: ['dream-image'] })
        .every((q) => q.state.data === undefined),
    ).toBe(true);
    localStorage.setItem('ritmo:demo-session', '1');
  });

  // O multipart de um File do jsdom não atravessa o fetch do Node; aqui as chamadas são simuladas.
  it('envia a foto em um segundo pedido e não repete o cadastro se ela falhar', async () => {
    const saved = { id: 'novo', hasImage: false } as never;
    const post = vi.spyOn(api, 'post').mockResolvedValue(saved);
    const put = vi
      .spyOn(api, 'put')
      .mockRejectedValue(new ApiError(413, 'TOO_LARGE', 'Foto grande demais.'));
    const client = new QueryClient();
    const { result } = renderHook(() => useSaveDream(), {
      wrapper: ({ children }) => (
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
      ),
    });
    const photo = new File(['jpeg'], 'foto.jpg', { type: 'image/jpeg' });

    const response = await result.current.mutateAsync({
      input: { title: 'Mar', why: '', manualProgress: 0, achieved: false },
      photo,
    });

    expect(post).toHaveBeenCalledTimes(1);
    expect(put.mock.calls[0]?.[0]).toBe('/dreams/novo/image');
    expect((put.mock.calls[0]?.[1] as FormData).get('file')).toBeInstanceOf(File);
    expect(response).toMatchObject({ dream: { id: 'novo' }, photoError: { status: 413 } });
    vi.restoreAllMocks();
  });
});
