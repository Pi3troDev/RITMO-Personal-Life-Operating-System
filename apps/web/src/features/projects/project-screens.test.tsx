// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { createProjectInputSchema, type Project } from '@ritmo/shared';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ProjectDialog } from './project-dialog';
import { ProjectLinks } from './project-links';

const mocks = vi.hoisted(() => ({
  create: vi.fn(),
  update: vi.fn(),
  saveLogo: vi.fn(),
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
}));

vi.mock('./api', () => ({
  MAX_LOGO_BYTES: 1024 * 1024,
  LOGO_TYPES: 'image/png',
  useCreateProject: () => ({ mutateAsync: mocks.create, isPending: false }),
  useUpdateProject: () => ({ mutateAsync: mocks.update, isPending: false }),
  useSaveLogo: () => ({ mutateAsync: mocks.saveLogo, isPending: false }),
}));
vi.mock('@/features/areas/api', () => ({ useAreas: () => ({ data: [] }) }));
vi.mock('sonner', () => ({ toast: { success: mocks.toastSuccess, error: mocks.toastError } }));

const project: Project = {
  id: 'p1',
  name: 'RITMO',
  description: null,
  areaId: null,
  goalId: null,
  status: 'active',
  dueDate: null,
  siteUrl: 'https://ritmo.dev',
  repositoryUrl: null,
  logoUpdatedAt: null,
  openTaskCount: 0,
  doneTaskCount: 0,
  progress: 0,
  createdAt: '2026-12-01T10:00:00Z',
};

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

function renderDialog(existing?: Project) {
  return render(
    <MemoryRouter>
      <ProjectDialog project={existing} onClose={() => {}} />
    </MemoryRouter>,
  );
}

describe('ProjectLinks', () => {
  it('opens external links safely in a new tab', () => {
    render(<ProjectLinks project={project} />);
    const link = screen.getByRole('link', { name: /site/i });
    expect(link).toHaveAttribute('href', 'https://ritmo.dev');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    expect(link).toHaveAttribute('target', '_blank');
  });

  it('never turns a script address into a link', () => {
    render(<ProjectLinks project={{ ...project, siteUrl: 'javascript:alert(1)' }} />);
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });
});

describe('project links validation', () => {
  it('accepts only web addresses', () => {
    const valid = (siteUrl: string) => createProjectInputSchema.safeParse({ name: 'x', siteUrl }).success;
    expect(valid('https://ritmo.dev/a?b=1')).toBe(true);
    expect(valid('javascript:alert(1)')).toBe(false);
    expect(valid('ritmo.dev')).toBe(false);
    expect(valid('https://user:pass@ritmo.dev')).toBe(false);
  });
});

describe('ProjectDialog', () => {
  it('shows the error next to the bad link and does not save', async () => {
    renderDialog();
    await userEvent.type(screen.getByLabelText('Nome'), 'Novo');
    await userEvent.type(screen.getByLabelText(/link do site/i), 'ritmo.dev');
    await userEvent.click(screen.getByRole('button', { name: /criar projeto/i }));

    expect(screen.getByRole('alert')).toHaveTextContent('http://');
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it('refuses a logo above 1 MB before sending anything', async () => {
    renderDialog(project);
    const huge = new File([new Uint8Array(1024 * 1024 + 1)], 'grande.png', { type: 'image/png' });
    await userEvent.upload(screen.getByLabelText(/^logo/i), huge);

    expect(screen.getByRole('alert')).toHaveTextContent('1 MB');
    mocks.update.mockResolvedValue(project);
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }));
    await waitFor(() => expect(mocks.update).toHaveBeenCalled());
    expect(mocks.saveLogo).not.toHaveBeenCalled();
  });

  it('keeps the project and warns when only the logo fails', async () => {
    mocks.update.mockResolvedValue(project);
    mocks.saveLogo.mockRejectedValue(new Error('x'));
    renderDialog(project);
    await userEvent.upload(screen.getByLabelText(/^logo/i), new File(['x'], 'a.png', { type: 'image/png' }));
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }));

    await waitFor(() => expect(mocks.toastError).toHaveBeenCalled());
    expect(mocks.toastError.mock.calls[0]![0]).toContain('Projeto salvo');
    expect(mocks.saveLogo).toHaveBeenCalledWith({ id: 'p1', file: expect.any(File) });
  });
});
