import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { NavLink } from 'react-router';
import { RitmoSymbol } from '@/components/brand/ritmo-logo';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useSession } from '@/features/auth/api';
import { ProfileAvatar } from '@/features/profile/profile-page';
import { cn } from '@/lib/utils';
import { NAV_GROUPS, SYSTEM_ITEMS, TONE_VAR, type NavItem, type Tone } from '../navigation';

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <div className={cn('flex items-center gap-2.5', compact ? 'justify-center' : 'px-2')}>
      <RitmoSymbol className="h-8 w-auto shrink-0 text-foreground" />
      {compact ? (
        <span className="sr-only">RITMO</span>
      ) : (
        <span className="text-[17px] font-semibold tracking-tight">
          RITMO
        </span>
      )}
    </div>
  );
}

export function NavEntry({
  item,
  tone = 'primary',
  onNavigate,
  collapsed = false,
}: {
  item: NavItem;
  tone?: Tone;
  onNavigate?: () => void;
  collapsed?: boolean;
}) {
  const Icon = item.icon;
  const link = (
    <NavLink
      to={item.path}
      onClick={onNavigate}
      aria-label={collapsed ? item.label : undefined}
      style={{ '--tone': TONE_VAR[tone] } as React.CSSProperties}
      className={({ isActive }) =>
        cn(
          'group relative flex h-9 items-center rounded-lg text-[13.5px] transition-colors',
          collapsed ? 'justify-center' : 'gap-3 px-3',
          isActive
            ? 'bg-sidebar-accent font-medium text-foreground'
            : 'text-muted-foreground hover:bg-sidebar-accent/60 hover:text-foreground',
        )
      }
    >
      {({ isActive }) => (
        <>
          <span
            className={cn(
              'flex size-6 shrink-0 items-center justify-center rounded-md text-[var(--tone)] transition-colors',
              isActive
                ? 'bg-[color-mix(in_oklab,var(--tone)_26%,transparent)]'
                : 'bg-[color-mix(in_oklab,var(--tone)_13%,transparent)]',
            )}
          >
            <Icon className="size-[15px]" aria-hidden />
          </span>
          {collapsed ? null : <span className="truncate">{item.label}</span>}
          {!collapsed && !item.ready ? (
            <span className="ml-auto rounded-md border border-border px-1.5 py-px text-[10px] text-subtle-foreground">
              F{item.phase}
            </span>
          ) : null}
        </>
      )}
    </NavLink>
  );

  if (!collapsed) return link;
  return (
    <Tooltip>
      <TooltipTrigger asChild>{link}</TooltipTrigger>
      <TooltipContent side="right">{item.label}</TooltipContent>
    </Tooltip>
  );
}

interface SidebarProps {
  onNavigate?: () => void;
  collapsed?: boolean;
  onToggleCollapsed?: () => void;
}

export function Sidebar({ onNavigate, collapsed = false, onToggleCollapsed }: SidebarProps) {
  const { data: user } = useSession();
  return (
    <nav aria-label="Principal" className="flex h-full flex-col gap-4 px-2.5 pb-3 pt-3.5">
      <div
        className={cn('flex items-center', collapsed ? 'flex-col gap-3' : 'justify-between pr-1')}
      >
        <Logo compact={collapsed} />
        {onToggleCollapsed ? (
          <button
            type="button"
            onClick={onToggleCollapsed}
            aria-label={collapsed ? 'Expandir menu lateral' : 'Recolher menu lateral'}
            className="flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground"
          >
            {collapsed ? (
              <PanelLeftOpen className="size-4" />
            ) : (
              <PanelLeftClose className="size-4" />
            )}
          </button>
        ) : null}
      </div>

      <div className="scrollbar-thin -mx-1 flex-1 space-y-4 overflow-y-auto px-1">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            {collapsed ? (
              <div className="mx-3 mb-1.5 h-px bg-border" aria-hidden />
            ) : (
              <p className="eyebrow px-3 pb-1.5">{group.label}</p>
            )}
            <div className="flex flex-col gap-0.5">
              {group.items.map((item) => (
                <NavEntry
                  key={item.path}
                  item={item}
                  tone={group.tone}
                  onNavigate={onNavigate}
                  collapsed={collapsed}
                />
              ))}
            </div>
          </div>
        ))}

        <div className="border-t border-border pt-3">
          <div className="flex flex-col gap-0.5">
            {SYSTEM_ITEMS.map((item) => (
              <NavEntry
                key={item.path}
                item={item}
                onNavigate={onNavigate}
                collapsed={collapsed}
              />
            ))}
          </div>
        </div>
      </div>

      <div className="flex flex-col">
        {user && !collapsed ? (
          <NavLink
            to="/configuracoes"
            onClick={onNavigate}
            className="flex items-center gap-2.5 rounded-lg border border-border px-2.5 py-2 transition-colors hover:bg-sidebar-accent"
          >
            <ProfileAvatar name={user.name} />
            <div className="min-w-0">
              <p className="truncate text-[13px] font-medium leading-tight">{user.name}</p>
              <p className="truncate text-[11px] leading-tight text-subtle-foreground">
                {user.email}
              </p>
            </div>
          </NavLink>
        ) : null}
      </div>
    </nav>
  );
}
