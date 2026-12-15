import { ENGLISH_SKILL_LABELS, type EnglishPractice } from '@ritmo/shared';
import { subDays } from 'date-fns';
import { Headphones, Pencil } from 'lucide-react';
import { lazy, Suspense, useState } from 'react';
import { EmptyState, ErrorState, RowsSkeleton } from '@/components/shared/states';
import { Button } from '@/components/ui/button';
import { formatRelativeDay, fromDateKey, toDateKey } from '@/lib/dates';
import { formatDuration } from '@/lib/format';
import { usePractice } from '../api';
import { groupPracticeByDay } from '../logic';
import { SKILL_STYLE } from '../skills';
import { Diary } from './diary';
import { PracticeDialog } from './practice-dialog';
import { PracticeForm } from './practice-form';

// O Ditado é dos cartões: só baixa quando esta aba abre.
const DictationView = lazy(() =>
  import('../cards/dictation-view').then((m) => ({ default: m.DictationView })),
);

const RECENT_DAYS = 14;

function RecentDays({ today, onEdit }: { today: string; onEdit: (p: EnglishPractice) => void }) {
  const from = toDateKey(subDays(fromDateKey(today), RECENT_DAYS - 1));
  const practice = usePractice(from, today);

  return (
    <section aria-labelledby="recent-title" className="surface p-4 sm:p-5">
      <h2 id="recent-title" className="mb-3 text-sm font-semibold">
        Últimos {RECENT_DAYS} dias
      </h2>
      {practice.isPending ? (
        <RowsSkeleton rows={3} />
      ) : practice.isError ? (
        <ErrorState error={practice.error} onRetry={() => void practice.refetch()} />
      ) : practice.data.length === 0 ? (
        <EmptyState
          icon={Headphones}
          title="Nenhuma prática nos últimos dias"
          description="Ouviu um podcast, leu uma matéria, falou com alguém? Registre acima, mesmo que sejam 10 minutos."
          className="py-8"
        />
      ) : (
        <ul className="space-y-4">
          {groupPracticeByDay(practice.data).map((day) => (
            <li key={day.date}>
              <p className="mb-1.5 flex items-baseline justify-between text-xs text-muted-foreground">
                <span className="font-medium">{formatRelativeDay(fromDateKey(day.date))}</span>
                <span className="tabular">{formatDuration(day.minutes)}</span>
              </p>
              <ul className="space-y-1.5">
                {day.items.map((item) => {
                  const { icon: Icon, tone } = SKILL_STYLE[item.skill];
                  return (
                    <li
                      key={item.id}
                      style={{ '--tone': tone } as React.CSSProperties}
                      className="flex items-center gap-3 rounded-xl border border-[color-mix(in_oklab,var(--tone)_30%,var(--border))] bg-[color-mix(in_oklab,var(--tone)_9%,transparent)] p-2.5"
                    >
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[color-mix(in_oklab,var(--tone)_22%,transparent)] text-[var(--tone)]">
                        <Icon className="size-4" aria-hidden />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">
                          {ENGLISH_SKILL_LABELS[item.skill]}
                        </span>
                        {item.note ? (
                          <span className="block truncate text-xs text-muted-foreground">{item.note}</span>
                        ) : null}
                      </span>
                      <span className="shrink-0 text-sm font-semibold tabular">
                        {formatDuration(item.minutes)}
                      </span>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Editar a prática de ${ENGLISH_SKILL_LABELS[item.skill]} de ${item.date}`}
                        onClick={() => onEdit(item)}
                      >
                        <Pencil aria-hidden />
                      </Button>
                    </li>
                  );
                })}
              </ul>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** Registro rápido de minutos, os últimos dias, o diário de escrita e o ditado. */
export function PracticeView({ today }: { today: string }) {
  const [editing, setEditing] = useState<EnglishPractice>();

  return (
    <div className="space-y-5">
      <PracticeForm />
      <RecentDays today={today} onEdit={setEditing} />
      <Diary today={today} />
      <section aria-labelledby="dictation-title" className="space-y-3">
        <h2 id="dictation-title" className="text-sm font-semibold">
          Ditado
        </h2>
        <Suspense fallback={<RowsSkeleton rows={3} />}>
          <DictationView />
        </Suspense>
      </section>
      {editing ? <PracticeDialog practice={editing} onClose={() => setEditing(undefined)} /> : null}
    </div>
  );
}
