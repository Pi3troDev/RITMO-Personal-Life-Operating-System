import type { Notification, NotificationList } from '@ritmo/shared';
import { Check, X } from 'lucide-react';
import { useId } from 'react';
import { Link } from 'react-router';
import { toast } from 'sonner';
import { ErrorState, RowsSkeleton } from '@/components/shared/states';
import { Button } from '@/components/ui/button';
import { errorMessage } from '@/lib/http';
import { cn } from '@/lib/utils';
import { useMarkNotification } from './api';
import { describeWhen, TYPE_INFO } from './labels';

const onError = (error: unknown) => toast.error(errorMessage(error));

function NoticeRow({
  notice,
  today,
  onNavigate,
}: {
  notice: Notification;
  today: string;
  onNavigate: () => void;
}) {
  const mark = useMarkNotification();
  // Os botões se descrevem pela data: o mesmo compromisso pode aparecer hoje e amanhã.
  const whenId = useId();
  const { icon: Icon, label } = TYPE_INFO[notice.type];
  const read = () => mark.mutate({ key: notice.key, state: 'read' }, { onError });

  return (
    <li className={cn('flex items-start gap-2.5 py-2 pl-3 pr-1', !notice.read && 'bg-muted/60')}>
      <span
        className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg bg-accent"
        title={label}
      >
        <Icon className={cn('size-3.5', notice.read ? 'text-muted-foreground' : 'text-primary')} aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <Link
          to={TYPE_INFO[notice.type].link}
          onClick={() => {
            if (!notice.read) read();
            onNavigate();
          }}
          className={cn(
            'line-clamp-2 break-words text-sm leading-snug hover:underline',
            notice.read ? 'text-muted-foreground' : 'font-medium text-foreground',
          )}
        >
          {notice.title}
        </Link>
        <p
          id={whenId}
          className={cn('mt-0.5 text-xs', notice.overdue ? 'text-destructive' : 'text-muted-foreground')}
        >
          {label} · {describeWhen(notice, today)}
          {notice.read ? null : <span className="sr-only"> · Novo</span>}
        </p>
      </div>
      <div className="flex shrink-0 items-center">
        {notice.read ? null : (
          <Button
            variant="ghost"
            size="icon"
            className="size-8"
            disabled={mark.isPending}
            aria-describedby={whenId}
            aria-label={`Marcar como lido: ${notice.title}`}
            title="Marcar como lido"
            onClick={read}
          >
            <Check aria-hidden />
          </Button>
        )}
        <Button
          variant="ghost"
          size="icon"
          className="size-8"
          disabled={mark.isPending}
          aria-describedby={whenId}
          aria-label={`Dispensar: ${notice.title}`}
          title="Dispensar"
          onClick={() => mark.mutate({ key: notice.key, state: 'dismissed' }, { onError })}
        >
          <X aria-hidden />
        </Button>
      </div>
    </li>
  );
}

/** Os avisos em formato de notificação, um embaixo do outro. */
export function NoticeList({
  list,
  error,
  onRetry,
  onNavigate,
}: {
  list: NotificationList | undefined;
  error: unknown;
  onRetry: () => void;
  onNavigate: () => void;
}) {
  if (error) return <ErrorState error={error} onRetry={onRetry} />;
  if (!list) return <RowsSkeleton />;
  if (list.items.length === 0) {
    return (
      <p className="px-4 py-8 text-center text-sm text-muted-foreground">Nada pedindo atenção.</p>
    );
  }
  return (
    <>
      <ul aria-label="Avisos" className="divide-y divide-border">
        {list.items.map((notice) => (
          <NoticeRow key={notice.key} notice={notice} today={list.today} onNavigate={onNavigate} />
        ))}
      </ul>
      {list.truncated ? (
        <p className="px-3 py-2 text-xs text-muted-foreground">
          Há mais itens. Resolva ou dispense alguns para ver os próximos.
        </p>
      ) : null}
    </>
  );
}
