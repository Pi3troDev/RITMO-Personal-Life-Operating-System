import type { AgendaItem, EnglishClass, EnglishSettings } from '@ritmo/shared';
import { CalendarCheck, CalendarX, CalendarSearch, ClipboardPen, Pencil, Plus, Settings2, Star } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { EmptyState, ErrorState, RowsSkeleton } from '@/components/shared/states';
import { Button } from '@/components/ui/button';
import { formatRelativeDay, fromDateKey } from '@/lib/dates';
import { formatDuration } from '@/lib/format';
import { useNow } from '@/lib/use-now';
import { useEnglishClasses } from '../api';
import {
  classDateOf,
  classWhen,
  countdownText,
  eventMinutes,
  eventRefOf,
  splitClasses,
} from '../logic';
import { ClassPlace } from '../today/next-class-card';
import { ClassDialog, type ClassDraft } from './class-dialog';
import { SettingsDialog } from './settings-dialog';
import { useClassEvents } from './use-class-events';

type Open =
  | { kind: 'class'; registered: EnglishClass | null; draft?: ClassDraft }
  | { kind: 'settings' };

function draftOf(item: AgendaItem): ClassDraft {
  return {
    title: item.title,
    date: classDateOf(item),
    minutes: eventMinutes(item),
    eventRef: eventRefOf(item),
  };
}

function Stars({ rating }: { rating: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" role="img" aria-label={`Nota ${rating} de 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          aria-hidden
          className={n <= rating ? 'size-3.5 fill-[var(--amber)] text-[var(--amber)]' : 'size-3.5 text-muted-foreground/50'}
        />
      ))}
    </span>
  );
}

function UpcomingList({ items, now }: { items: AgendaItem[]; now: Date }) {
  return (
    <ul className="space-y-2">
      {items.map((item) => {
        const start = new Date(item.start);
        return (
          <li
            key={item.id}
            className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border bg-card/60 p-3"
          >
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{item.title}</p>
              <p className="text-xs text-muted-foreground">{classWhen(item)}</p>
              <p className="text-xs font-medium text-[var(--amber)]">
                {start <= now ? 'Acontecendo agora' : countdownText(start, now)}
              </p>
            </div>
            <ClassPlace location={item.location} />
          </li>
        );
      })}
    </ul>
  );
}

function PendingList({ items, onRegister }: { items: AgendaItem[]; onRegister: (item: AgendaItem) => void }) {
  return (
    <ul className="space-y-2">
      {items.map((item) => (
        <li
          key={item.id}
          className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-[color-mix(in_oklab,var(--amber)_40%,var(--border))] bg-[color-mix(in_oklab,var(--amber)_8%,transparent)] p-3"
        >
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{item.title}</p>
            <p className="text-xs text-muted-foreground">{classWhen(item)}</p>
          </div>
          <Button size="sm" onClick={() => onRegister(item)} aria-label={`Registrar a aula ${item.title} de ${classWhen(item)}`}>
            <ClipboardPen aria-hidden /> Registrar aula
          </Button>
        </li>
      ))}
    </ul>
  );
}

function History({ classes, onEdit }: { classes: EnglishClass[]; onEdit: (c: EnglishClass) => void }) {
  return (
    <ul className="space-y-2">
      {classes.map((c) => (
        <li key={c.id} className="flex items-start gap-3 rounded-xl border bg-card/60 p-3">
          <div className="min-w-0 flex-1">
            <p className="flex flex-wrap items-center gap-x-2 text-sm font-medium">
              <span className="truncate">{c.title}</span>
              {c.rating ? <Stars rating={c.rating} /> : null}
            </p>
            <p className="text-xs text-muted-foreground tabular">
              {formatRelativeDay(fromDateKey(c.date))} · {formatDuration(c.minutes)}
            </p>
            {c.learned ? (
              <p className="mt-1 line-clamp-2 whitespace-pre-line text-sm text-muted-foreground">
                {c.learned}
              </p>
            ) : null}
          </div>
          <Button variant="ghost" size="icon-sm" aria-label={`Editar o registro da aula ${c.title} de ${c.date}`} onClick={() => onEdit(c)}>
            <Pencil aria-hidden />
          </Button>
        </li>
      ))}
    </ul>
  );
}

export function ClassesView({ settings, today }: { settings: EnglishSettings; today: string }) {
  const now = useNow(30_000);
  const [open, setOpen] = useState<Open>();
  const { agenda, events, googleConnected } = useClassEvents(today, settings);
  const classes = useEnglishClasses();
  const close = () => setOpen(undefined);

  const settingsButton = (
    <Button variant="outline" size="sm" onClick={() => setOpen({ kind: 'settings' })}>
      <Settings2 aria-hidden /> Configurações
    </Button>
  );

  const header = (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <p className="min-w-0 text-sm text-muted-foreground">
        {settings.classKeywords.length > 0 ? (
          <>
            Eventos do Google Calendar com{' '}
            <span className="font-medium text-foreground">{settings.classKeywords.join(', ')}</span> no
            nome.
          </>
        ) : (
          'Sem palavras para procurar as aulas: adicione algumas nas configurações.'
        )}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={() => setOpen({ kind: 'class', registered: null })}>
          <Plus aria-hidden /> Aula avulsa
        </Button>
        {settingsButton}
      </div>
    </div>
  );

  let body;
  if (agenda.isPending || classes.isPending) {
    body = <RowsSkeleton rows={4} />;
  } else if (agenda.isError || classes.isError) {
    const failed = agenda.isError ? agenda : classes;
    body = <ErrorState error={failed.error} onRetry={() => void failed.refetch()} />;
  } else {
    const { upcoming, toRegister } = splitClasses(events, classes.data, now);
    const nothing = events.length === 0;
    body = (
      <div className="space-y-6">
        {nothing ? (
          googleConnected ? (
            <EmptyState
              icon={CalendarSearch}
              title="Nenhuma aula encontrada nos últimos nem nos próximos 30 dias"
              description={
                settings.classKeywords.length > 0
                  ? `Dê ao evento no Google Calendar um nome com uma destas palavras: ${settings.classKeywords.join(', ')}. Ex.: “Conversação em inglês”. Você também pode mudar as palavras.`
                  : 'Não há palavras para procurar. Adicione algumas nas configurações, como “inglês” ou “english”.'
              }
              action={settingsButton}
            />
          ) : (
            <EmptyState
              icon={CalendarX}
              title="Conecte o Google Calendar para ver suas aulas"
              description="Na Agenda, toque em “Conectar ao Google” e aprove o acesso só de leitura. Depois, dê ao evento da aula um nome com “inglês” ou “english” e ele aparece aqui."
              action={
                <Button asChild>
                  <Link to="/agenda">Ir para a Agenda</Link>
                </Button>
              }
            />
          )
        ) : (
          <>
            <section aria-labelledby="classes-pending-title">
              <h2 id="classes-pending-title" className="mb-3 flex items-center gap-2 text-sm font-semibold">
                <ClipboardPen className="size-4 text-[var(--amber)]" aria-hidden /> Para registrar
                <span className="font-normal text-muted-foreground tabular">{toRegister.length}</span>
              </h2>
              {toRegister.length === 0 ? (
                <p className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">
                  Tudo registrado. Depois de cada aula, anote o que aprendeu aqui.
                </p>
              ) : (
                <PendingList
                  items={toRegister}
                  onRegister={(item) => setOpen({ kind: 'class', registered: null, draft: draftOf(item) })}
                />
              )}
            </section>
            <section aria-labelledby="classes-upcoming-title">
              <h2 id="classes-upcoming-title" className="mb-3 flex items-center gap-2 text-sm font-semibold">
                <CalendarCheck className="size-4 text-primary" aria-hidden /> Próximas aulas
                <span className="font-normal text-muted-foreground tabular">{upcoming.length}</span>
              </h2>
              {upcoming.length === 0 ? (
                <p className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">
                  Nenhuma aula marcada nos próximos 30 dias.
                </p>
              ) : (
                <UpcomingList items={upcoming} now={now} />
              )}
            </section>
          </>
        )}

        <section aria-labelledby="classes-history-title">
          <h2 id="classes-history-title" className="mb-3 text-sm font-semibold">
            Aulas registradas
            <span className="ml-2 font-normal text-muted-foreground tabular">{classes.data.length}</span>
          </h2>
          {classes.data.length === 0 ? (
            <p className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">
              Nenhum registro ainda. Registre a primeira aula para acompanhar o que você aprende.
            </p>
          ) : (
            <History classes={classes.data} onEdit={(registered) => setOpen({ kind: 'class', registered })} />
          )}
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {header}
      {body}
      {open?.kind === 'class' ? (
        <ClassDialog registered={open.registered} draft={open.draft} onClose={close} />
      ) : null}
      {open?.kind === 'settings' ? <SettingsDialog settings={settings} onClose={close} /> : null}
    </div>
  );
}
