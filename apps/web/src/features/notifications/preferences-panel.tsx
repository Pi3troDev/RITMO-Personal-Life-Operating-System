import type { NotificationPreferences } from '@ritmo/shared';
import { useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { ErrorState, RowsSkeleton } from '@/components/shared/states';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { errorMessage } from '@/lib/http';
import { useNotificationPreferences, useSavePreferences } from './api';
import { browserNoticeEnabled, browserNoticeSupported, setBrowserNotice } from './browser-notice';
import { TYPE_INFO, TYPE_ORDER } from './labels';

const FIELDS = {
  task: 'tasks',
  event: 'events',
  english: 'english',
  habit: 'habits',
  bill: 'bills',
  goal: 'goals',
  finance_goal: 'financeGoals',
} as const;

function Row(props: { id: string; label: string; hint: string; children: ReactNode }) {
  return (
    <li className="flex min-h-touch items-center justify-between gap-4 py-2">
      <label htmlFor={props.id} className="min-w-0">
        <span className="block text-sm font-medium">{props.label}</span>
        <span className="block text-xs text-muted-foreground">{props.hint}</span>
      </label>
      {props.children}
    </li>
  );
}

function BrowserNoticeRow() {
  const [on, setOn] = useState(browserNoticeEnabled);
  const supported = browserNoticeSupported();

  async function toggle(next: boolean) {
    const result = await setBrowserNotice(next);
    setOn(result);
    if (next && !result) toast.error('O navegador não deu permissão para avisos.');
  }

  return (
    <Row
      id="aviso-navegador"
      label="Aviso do navegador"
      hint={
        supported
          ? 'Só neste aparelho e com o app aberto. O texto diz apenas quantos avisos chegaram.'
          : 'Este navegador não oferece avisos.'
      }
    >
      <Switch id="aviso-navegador" checked={on} disabled={!supported} onCheckedChange={(v) => void toggle(v)} />
    </Row>
  );
}

export function PreferencesPanel() {
  const preferences = useNotificationPreferences();
  const save = useSavePreferences();

  if (preferences.isPending) return <RowsSkeleton />;
  if (preferences.isError) {
    return <ErrorState error={preferences.error} onRetry={() => void preferences.refetch()} />;
  }
  // Enquanto salva, mostra o que a pessoa acabou de escolher.
  const current: NotificationPreferences = save.isPending ? save.variables : preferences.data;

  function change(patch: Partial<NotificationPreferences>) {
    save.mutate({ ...current, ...patch }, { onError: (error) => toast.error(errorMessage(error)) });
  }

  return (
    <div className="space-y-3 px-3 py-3">
      <section aria-labelledby="types-title" >
        <h3 id="types-title" className="text-xs font-semibold text-muted-foreground">
          O que você quer receber
        </h3>
        <ul className="mt-1 divide-y divide-border">
          {TYPE_ORDER.map((type) => (
            <Row key={type} id={`aviso-${type}`} label={TYPE_INFO[type].label} hint={TYPE_INFO[type].hint}>
              <Switch
                id={`aviso-${type}`}
                checked={current[FIELDS[type]]}
                disabled={save.isPending}
                onCheckedChange={(on) => change({ [FIELDS[type]]: on })}
              />
            </Row>
          ))}
        </ul>
      </section>
      <section aria-labelledby="when-title" >
        <h3 id="when-title" className="text-xs font-semibold text-muted-foreground">
          Quando e onde
        </h3>
        <ul className="mt-1 divide-y divide-border">
          <Row id="aviso-horario" label="Lembretes do dia a partir de" hint="Vale para hábitos e tarefas de hoje.">
            <Input
              id="aviso-horario"
              type="time"
              className="h-10 w-28 shrink-0"
              key={preferences.data.dayStart}
              defaultValue={preferences.data.dayStart}
              onBlur={(event) => {
                const dayStart = event.target.value;
                if (dayStart && dayStart !== current.dayStart) change({ dayStart });
              }}
            />
          </Row>
          <BrowserNoticeRow />
        </ul>
      </section>
    </div>
  );
}
