// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GoogleConnect } from './google-connect';

const mocks = vi.hoisted(() => ({
  status: { data: undefined as unknown },
  connect: vi.fn(),
  disconnect: vi.fn(),
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
}));

vi.mock('./google-api', () => ({
  googleKey: ['integrations', 'google'],
  useGoogleStatus: () => ({ data: mocks.status.data }),
  useConnectGoogle: () => ({ mutate: mocks.connect, isPending: false }),
  useDisconnectGoogle: () => ({ mutate: mocks.disconnect, isPending: false }),
}));
vi.mock('sonner', () => ({ toast: { success: mocks.toastSuccess, error: mocks.toastError } }));

function renderAt(url: string) {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={[url]}>
        <GoogleConnect />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('GoogleConnect', () => {
  it('renders nothing until the status is known', () => {
    mocks.status.data = undefined;
    const { container } = renderAt('/agenda');
    expect(container).toBeEmptyDOMElement();
  });

  it('disables the button and explains why when the server has no Google credentials', () => {
    mocks.status.data = { configured: false, connected: false, email: null };
    renderAt('/agenda');
    const button = screen.getByRole('button', { name: /conectar ao google/i });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('title', expect.stringContaining('GOOGLE_CALENDAR.md'));
  });

  it('starts the connection when clicked', async () => {
    mocks.status.data = { configured: true, connected: false, email: null };
    renderAt('/agenda');
    await userEvent.click(screen.getByRole('button', { name: /conectar ao google/i }));
    expect(mocks.connect).toHaveBeenCalledTimes(1);
  });

  it('shows the connected account and lets the user disconnect', async () => {
    mocks.status.data = { configured: true, connected: true, email: 'ana@gmail.com' };
    renderAt('/agenda');
    expect(screen.getByText(/ana@gmail\.com/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /desconectar/i }));
    expect(mocks.disconnect).toHaveBeenCalledTimes(1);
  });

  it('announces a successful return from Google', async () => {
    mocks.status.data = { configured: true, connected: true, email: null };
    renderAt('/agenda?google=conectado');
    await waitFor(() => expect(mocks.toastSuccess).toHaveBeenCalledTimes(1));
    expect(mocks.toastError).not.toHaveBeenCalled();
  });

  it('announces a failed return from Google', async () => {
    mocks.status.data = { configured: true, connected: false, email: null };
    renderAt('/agenda?google=erro');
    await waitFor(() => expect(mocks.toastError).toHaveBeenCalledTimes(1));
    expect(mocks.toastSuccess).not.toHaveBeenCalled();
  });

  it('ignores any other value of the google parameter', () => {
    mocks.status.data = { configured: true, connected: false, email: null };
    renderAt('/agenda?google=qualquer-coisa');
    expect(mocks.toastSuccess).not.toHaveBeenCalled();
    expect(mocks.toastError).not.toHaveBeenCalled();
  });
});
