import { Plus, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Outlet } from 'react-router';
import { Button } from '@/components/ui/button';
import { useSessionExpiry } from '@/features/auth/api';
import { QuickCapture } from '@/features/capture/quick-capture';
import { NotificationBell } from '@/features/notifications/notification-bell';
import { DEMO_MODE } from '@/lib/env';
import { cn } from '@/lib/utils';
import { CommandPalette } from './command-palette';
import { MobileNav } from './mobile-nav';
import { Logo, Sidebar } from './sidebar';
import { ThemeToggle } from './theme-toggle';
import { UserMenu } from './user-menu';

const COLLAPSE_KEY = 'ritmo:sidebar-collapsed';

function isTypingTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName);
}

function readCollapsed(): boolean {
  try {
    return localStorage.getItem(COLLAPSE_KEY) === '1';
  } catch {
    return false;
  }
}

export function AppShell() {
  const [captureOpen, setCaptureOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(readCollapsed);
  useSessionExpiry();

  function toggleCollapsed() {
    setCollapsed((current) => {
      try {
        localStorage.setItem(COLLAPSE_KEY, current ? '0' : '1');
      } catch {
        /* preference just won't persist */
      }
      return !current;
    });
  }

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setPaletteOpen((open) => !open);
        return;
      }
      if (event.key.toLowerCase() === 'a' && !event.metaKey && !event.ctrlKey && !event.altKey) {
        if (isTypingTarget(event.target) || document.querySelector('[role="dialog"]')) return;
        event.preventDefault();
        setCaptureOpen(true);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <div className="min-h-dvh bg-background lg:flex lg:h-dvh lg:overflow-hidden">
      <a
        href="#conteudo"
        className="sr-only z-50 rounded-md bg-primary-fill px-3 py-2 text-sm text-primary-fill-foreground focus:not-sr-only focus:fixed focus:left-3 focus:top-3"
      >
        Ir para o conteúdo
      </a>

      <aside
        className={cn(
          'hidden shrink-0 overflow-hidden border-r border-sidebar-border bg-sidebar transition-[width] duration-[var(--duration-base)] ease-out lg:block',
          collapsed ? 'w-[4.25rem]' : 'w-sidebar',
        )}
      >
        <Sidebar collapsed={collapsed} onToggleCollapsed={toggleCollapsed} />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col lg:overflow-hidden">
        {DEMO_MODE ? (
          <div className="border-b border-border px-4 py-1 text-center text-[11px] text-muted-foreground">
            <strong className="font-medium">Modo demonstração</strong> · dados de exemplo, nada é
            salvo no servidor
          </div>
        ) : null}

        <header className="sticky top-0 z-30 flex h-[calc(3.5rem+env(safe-area-inset-top))] shrink-0 items-center gap-2 border-b border-border bg-background px-4 pt-[env(safe-area-inset-top)] lg:px-7">
          <div className="lg:hidden">
            <Logo />
          </div>
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            className="hidden h-9 w-72 items-center gap-2.5 rounded-lg border border-border bg-card px-3 text-[13px] text-muted-foreground transition-colors hover:bg-accent hover:text-foreground lg:flex"
          >
            <Search className="size-3.5" aria-hidden />
            <span className="flex-1 text-left">Buscar ou ir para…</span>
            <kbd className="rounded-md border border-border/70 px-1.5 py-px font-sans text-[10px]">
              Ctrl K
            </kbd>
          </button>
          <div className="ml-auto flex items-center gap-1.5">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setPaletteOpen(true)}
              aria-label="Buscar ou ir para"
            >
              <Search />
            </Button>
            <Button
              onClick={() => setCaptureOpen(true)}
              className="hidden h-9 gap-1.5 pl-3 pr-2.5 lg:inline-flex"
            >
              <Plus aria-hidden />
              Adicionar
              <kbd className="ml-1 rounded-md border border-primary-fill-foreground/30 px-1.5 py-px font-sans text-[10px]">
                A
              </kbd>
            </Button>
            <NotificationBell />
            <ThemeToggle />
            <UserMenu />
          </div>
        </header>

        <main id="conteudo" className="scrollbar-thin flex-1 lg:overflow-y-auto">
          <div className="mx-auto w-full max-w-content px-4 py-6 pb-32 lg:px-8 lg:py-8 lg:pb-12">
            <Outlet />
          </div>
        </main>
      </div>

      <MobileNav onCapture={() => setCaptureOpen(true)} />
      <QuickCapture open={captureOpen} onOpenChange={setCaptureOpen} />
      <CommandPalette
        open={paletteOpen}
        onOpenChange={setPaletteOpen}
        onCapture={() => setCaptureOpen(true)}
      />
    </div>
  );
}
