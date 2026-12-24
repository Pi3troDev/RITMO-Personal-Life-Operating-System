import {
  BIBLE_BOOKS,
  biblePlanInputSchema,
  type BibleBook,
  type BiblePlan,
  type BiblePlanScope,
  type Testament,
} from '@ritmo/shared';
import { ExternalLink } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { Field, FormDialog, NativeSelect } from '@/features/studies/form-dialog';
import { todayKey } from '@/lib/dates';
import { cn } from '@/lib/utils';
import { useBibleProgress, useMarkBook, useMarkChapter, useSavePlan } from './api';
import { Loaded } from './common';
import { day } from './duration';
import { READER_NAME, readerUrl } from './links';

const TOTAL = BIBLE_BOOKS.reduce((sum, book) => sum + book.chapters, 0);

const SCOPES: Record<BiblePlanScope, string> = {
  bible: 'Bíblia inteira',
  old_testament: 'Antigo Testamento',
  new_testament: 'Novo Testamento',
};

const chapters = (n: number) => `${n} ${n === 1 ? 'capítulo' : 'capítulos'}`;

function planText(plan: BiblePlan) {
  if (plan.readChapters >= plan.totalChapters) return 'Leitura concluída.';
  if (plan.chaptersPerDay === null) return 'A data passou. Ajuste a meta quando quiser.';
  return `${chapters(plan.chaptersPerDay)} por dia até ${day(plan.targetDate)}.`;
}

function PlanDialog({ plan, onClose }: { plan: BiblePlan | null; onClose: () => void }) {
  const [scope, setScope] = useState<BiblePlanScope>(plan?.scope ?? 'bible');
  const [targetDate, setTargetDate] = useState(plan?.targetDate ?? '');
  const [error, setError] = useState<string | null>(null);
  const save = useSavePlan();

  function submit() {
    const parsed = biblePlanInputSchema.safeParse({ scope, targetDate });
    if (!parsed.success) return setError(parsed.error.issues[0]?.message ?? 'Dados inválidos.');
    if (parsed.data.targetDate < todayKey()) return setError('Escolha uma data de hoje em diante.');
    save.mutate(parsed.data, { onSuccess: onClose });
  }

  return (
    <FormDialog
      title="Meta de leitura"
      description="O que você quer ler e até quando."
      submitLabel="Salvar"
      busy={save.isPending}
      error={error}
      deleteLabel="Apagar a meta"
      onDelete={plan ? () => save.mutate(null, { onSuccess: onClose }) : undefined}
      onClose={onClose}
      onSubmit={submit}
    >
      <Field label="O que ler" htmlFor="plan-scope">
        <NativeSelect
          id="plan-scope"
          value={scope}
          onChange={(e) => setScope(e.target.value as BiblePlanScope)}
        >
          {Object.entries(SCOPES).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </NativeSelect>
      </Field>
      <Field label="Terminar até" htmlFor="plan-date">
        <Input
          id="plan-date"
          type="date"
          min={todayKey()}
          value={targetDate}
          onChange={(e) => {
            setTargetDate(e.target.value);
            setError(null);
          }}
        />
      </Field>
    </FormDialog>
  );
}

function BookChapters({
  book,
  read,
  onClose,
}: {
  book: BibleBook;
  read: ReadonlySet<number>;
  onClose: () => void;
}) {
  const mark = useMarkChapter();
  const markAll = useMarkBook();
  const [confirming, setConfirming] = useState(false);
  const all = Array.from({ length: book.chapters }, (_, i) => i + 1);
  const next = all.find((n) => !read.has(n)) ?? 1;

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        showCloseButton={false}
        className="flex max-h-[92dvh] flex-col gap-4 overflow-y-auto sm:max-w-lg"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <DialogTitle>{book.name}</DialogTitle>
            <DialogDescription>
              {read.size} de {chapters(book.chapters)} lidos. Toque num capítulo para marcar.
            </DialogDescription>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={onClose}>
            Fechar
          </Button>
        </div>
        <ul className="grid grid-cols-5 gap-2 sm:grid-cols-8">
          {all.map((chapter) => (
            <li key={chapter}>
              <button
                type="button"
                aria-pressed={read.has(chapter)}
                aria-label={`Capítulo ${chapter}`}
                onClick={() => mark.mutate({ book: book.code, chapter, read: !read.has(chapter) })}
                className={cn(
                  'min-h-11 w-full rounded-lg border text-sm tabular outline-none focus-visible:ring-3 focus-visible:ring-ring/60',
                  read.has(chapter)
                    ? 'border-primary bg-primary font-semibold text-primary-foreground'
                    : 'border-border hover:bg-muted',
                )}
              >
                {chapter}
              </button>
            </li>
          ))}
        </ul>
        <a
          href={readerUrl(book.name, next)}
          target="_blank"
          rel="noopener noreferrer"
          referrerPolicy="no-referrer"
          className="inline-flex items-center gap-1.5 text-sm font-medium underline-offset-4 hover:underline"
        >
          <ExternalLink className="size-4" aria-hidden /> Ler {book.name} {next} no {READER_NAME}
        </a>
        <div className="flex flex-wrap gap-2 border-t pt-3">
          <Button
            type="button"
            variant="outline"
            disabled={read.size === book.chapters}
            onClick={() => markAll.mutate({ book: book.code, read: true })}
          >
            Marcar o livro inteiro
          </Button>
          {read.size > 0 ? (
            <Button
              type="button"
              variant={confirming ? 'destructive' : 'ghost'}
              onBlur={() => setConfirming(false)}
              onClick={() => {
                if (!confirming) return setConfirming(true);
                setConfirming(false);
                markAll.mutate({ book: book.code, read: false });
              }}
            >
              {confirming ? 'Confirmar: desmarcar tudo' : 'Desmarcar tudo'}
            </Button>
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function BibleTab() {
  const query = useBibleProgress();
  const [testament, setTestament] = useState<Testament>('old');
  const [opened, setOpened] = useState<BibleBook>();
  const [editingPlan, setEditingPlan] = useState(false);

  return (
    <Loaded query={query}>
      {(progress) => {
        const readBy = new Map(progress.books.map((b) => [b.book, new Set(b.chapters)]));
        const total = progress.books.reduce((sum, b) => sum + b.chapters.length, 0);
        const { plan } = progress;
        return (
          <div className="space-y-6">
            <div className="grid gap-3 sm:grid-cols-3">
              <section aria-label="Total lido" className="surface space-y-2 p-4">
                <p className="text-sm text-muted-foreground">Capítulos lidos</p>
                <p className="text-3xl font-semibold tabular">
                  {total}
                  <span className="text-base font-normal text-muted-foreground"> de {TOTAL}</span>
                </p>
                <Progress value={(total * 100) / TOTAL} aria-label="Progresso na Bíblia" />
              </section>
              <section aria-label="Lidos hoje" className="surface space-y-2 p-4">
                <p className="text-sm text-muted-foreground">Lidos hoje</p>
                <p className="text-3xl font-semibold tabular">{progress.chaptersToday}</p>
              </section>
              <section aria-label="Meta atual" className="surface space-y-2 p-4">
                <p className="text-sm text-muted-foreground">
                  {plan ? `Meta: ${SCOPES[plan.scope]}` : 'Meta de leitura'}
                </p>
                <p className="text-sm">{plan ? planText(plan) : 'Escolha o que ler e até quando.'}</p>
                {plan ? (
                  <p className="text-xs text-muted-foreground tabular">
                    {plan.readChapters} de {plan.totalChapters} capítulos
                  </p>
                ) : null}
                <Button variant="outline" size="sm" onClick={() => setEditingPlan(true)}>
                  {plan ? 'Ajustar meta' : 'Definir meta'}
                </Button>
              </section>
            </div>

            <div role="group" aria-label="Testamento" className="flex gap-2">
              {(['old', 'new'] as const).map((value) => (
                <Button
                  key={value}
                  variant={testament === value ? 'secondary' : 'ghost'}
                  aria-pressed={testament === value}
                  onClick={() => setTestament(value)}
                >
                  {value === 'old' ? SCOPES.old_testament : SCOPES.new_testament}
                </Button>
              ))}
            </div>
            <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
              {BIBLE_BOOKS.filter((b) => b.testament === testament).map((book) => {
                const count = readBy.get(book.code)?.size ?? 0;
                return (
                  <li key={book.code}>
                    <button
                      type="button"
                      onClick={() => setOpened(book)}
                      aria-label={`${book.name}: ${count} de ${chapters(book.chapters)} lidos`}
                      className="surface w-full space-y-2 p-3 text-left outline-none hover:border-foreground/30 focus-visible:ring-3 focus-visible:ring-ring/60"
                    >
                      <span className="flex items-baseline justify-between gap-2">
                        <span className="truncate text-sm font-medium">{book.name}</span>
                        <span className="text-xs text-muted-foreground tabular">
                          {count}/{book.chapters}
                        </span>
                      </span>
                      <Progress value={(count * 100) / book.chapters} aria-hidden />
                    </button>
                  </li>
                );
              })}
            </ul>

            {opened ? (
              <BookChapters
                book={opened}
                read={readBy.get(opened.code) ?? new Set()}
                onClose={() => setOpened(undefined)}
              />
            ) : null}
            {editingPlan ? <PlanDialog plan={plan} onClose={() => setEditingPlan(false)} /> : null}
          </div>
        );
      }}
    </Loaded>
  );
}
