import { ArrowLeft, Bell, Settings2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { errorMessage } from '@/lib/http';
import { useNotifications, useReadAllNotifications } from './api';
import { useBrowserNotice } from './browser-notice';
import { NoticeList } from './notice-list';
import { PreferencesPanel } from './preferences-panel';

/** O sino do topo: a contagem dos não lidos e a caixinha com os avisos e as preferências. */
export function NotificationBell() {
  const list = useNotifications();
  const readAll = useReadAllNotifications();
  const [open, setOpen] = useState(false);
  const [settings, setSettings] = useState(false);
  useBrowserNotice(list.data?.items);
  const unread = list.data?.unread ?? 0;
  const label = unread > 0 ? `Notificações: ${unread} não lidas` : 'Notificações';

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        // Sempre reabre nos avisos.
        if (!next) setSettings(false);
      }}
    >
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative" aria-label={label} title={label}>
          <Bell aria-hidden />
          {unread > 0 ? (
            <span
              aria-hidden
              className="tabular absolute -right-0.5 -top-0.5 min-w-4 rounded-full bg-primary-fill px-1 text-center text-[10px] font-semibold leading-4 text-primary-fill-foreground"
            >
              {unread > 99 ? '99+' : unread}
            </span>
          ) : null}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        sideOffset={8}
        aria-label="Notificações"
        className="w-[min(22rem,calc(100vw-1rem))] gap-0 overflow-hidden rounded-xl p-0"
      >
        <header className="flex min-h-11 items-center gap-1 border-b border-border py-1 pl-3 pr-1">
          <h2 className="mr-auto text-sm font-semibold">{settings ? 'Preferências' : 'Notificações'}</h2>
          {!settings && unread > 0 ? (
            <Button
              variant="ghost"
              size="sm"
              className="text-xs"
              disabled={readAll.isPending}
              onClick={() =>
                readAll.mutate(undefined, { onError: (error) => toast.error(errorMessage(error)) })
              }
            >
              Marcar tudo como lido
            </Button>
          ) : null}
          <Button
            variant="ghost"
            size="icon"
            aria-label={settings ? 'Voltar aos avisos' : 'Preferências de notificações'}
            title={settings ? 'Voltar aos avisos' : 'Preferências'}
            onClick={() => setSettings((value) => !value)}
          >
            {settings ? <ArrowLeft aria-hidden /> : <Settings2 aria-hidden />}
          </Button>
        </header>
        <div className="scrollbar-thin max-h-[min(26rem,70dvh)] overflow-y-auto">
          {settings ? (
            <PreferencesPanel />
          ) : (
            <NoticeList
              list={list.data}
              error={list.isError ? list.error : null}
              onRetry={() => void list.refetch()}
              onNavigate={() => setOpen(false)}
            />
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
