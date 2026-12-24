import { Menu, Plus } from 'lucide-react';
import { useState } from 'react';
import { NavLink } from 'react-router';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { cn } from '@/lib/utils';
import { ALL_NAV_ITEMS, MOBILE_TAB_PATHS } from '../navigation';
import { Sidebar } from './sidebar';

function Tab({ path }: { path: string }) {
  const item = ALL_NAV_ITEMS.find((i) => i.path === path);
  if (!item) return null;
  const Icon = item.icon;
  return (
    <NavLink
      to={item.path}
      className={({ isActive }) =>
        cn(
          'flex min-h-touch flex-1 flex-col items-center justify-center gap-0.5 rounded-xl text-[10px] font-medium transition-colors',
          isActive ? 'text-primary' : 'text-muted-foreground',
        )
      }
    >
      <Icon className="size-[19px]" aria-hidden />
      {item.label}
    </NavLink>
  );
}

export function MobileNav({ onCapture }: { onCapture: () => void }) {
  const [moreOpen, setMoreOpen] = useState(false);
  const [first, second, third] = MOBILE_TAB_PATHS;

  return (
    <>
      <nav
        aria-label="Navegação móvel"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden"
      >
        <div
          className="pointer-events-auto relative mx-auto flex h-16 max-w-md items-stretch rounded-2xl border border-border bg-popover px-1.5 shadow-lg"
        >
          <Tab path={first} />
          <Tab path={second} />
          <div className="flex flex-1 items-center justify-center">
            <button
              type="button"
              onClick={onCapture}
              aria-label="Adicionar rápido"
              className="flex size-11 items-center justify-center rounded-xl bg-primary-fill text-primary-fill-foreground transition-colors active:bg-primary-fill-hover"
            >
              <Plus className="size-6" aria-hidden />
            </button>
          </div>
          <Tab path={third} />
          <button
            type="button"
            onClick={() => setMoreOpen(true)}
            className="flex min-h-touch flex-1 flex-col items-center justify-center gap-0.5 rounded-xl text-[10px] font-medium text-muted-foreground"
          >
            <Menu className="size-[19px]" aria-hidden />
            Mais
          </button>
        </div>
      </nav>

      <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
        <SheetContent side="left" className="w-[19rem] p-0">
          <SheetHeader className="sr-only">
            <SheetTitle>Menu</SheetTitle>
            <SheetDescription>Todos os módulos do RITMO</SheetDescription>
          </SheetHeader>
          <Sidebar onNavigate={() => setMoreOpen(false)} />
        </SheetContent>
      </Sheet>
    </>
  );
}
