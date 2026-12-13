import { MOOD_LABELS, type Mood, type Reflection, type UpsertReflectionInput } from '@ritmo/shared';
import { Annoyed, Frown, Laugh, Meh, NotebookPen, Smile, type LucideIcon } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { errorMessage } from '@/lib/http';
import { cn } from '@/lib/utils';
import { useSaveReflection } from './api';

const QUESTIONS: { key: keyof Omit<UpsertReflectionInput, 'mood'>; label: string }[] = [
  { key: 'accomplished', label: 'O que consegui fazer?' },
  { key: 'pending', label: 'O que ficou pendente?' },
  { key: 'learned', label: 'O que aprendi?' },
  { key: 'improve', label: 'O que posso melhorar amanhã?' },
];

/** Cada humor tem rosto e cor; o nome vai junto, então a cor nunca informa sozinha. */
const MOODS: Record<Mood, { icon: LucideIcon; tone: string }> = {
  great: { icon: Laugh, tone: 'var(--primary)' },
  good: { icon: Smile, tone: 'var(--sky)' },
  neutral: { icon: Meh, tone: 'var(--violet)' },
  hard: { icon: Frown, tone: 'var(--amber)' },
  very_hard: { icon: Annoyed, tone: 'var(--coral)' },
};

const EMPTY: UpsertReflectionInput = { accomplished: '', pending: '', learned: '', improve: '', mood: null };

function toInput(reflection: Reflection | null): UpsertReflectionInput {
  if (!reflection) return EMPTY;
  const { accomplished, pending, learned, improve, mood } = reflection;
  return { accomplished, pending, learned, improve, mood };
}

export function ReflectionCard({ date, reflection }: { date: string; reflection: Reflection | null }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<UpsertReflectionInput>(EMPTY);
  const save = useSaveReflection(date);
  const current = toInput(reflection);
  const written = QUESTIONS.some(({ key }) => current[key]);

  function persist(input: UpsertReflectionInput, message: string, after?: () => void) {
    save.mutate(input, {
      onSuccess: () => {
        after?.();
        toast.success(message);
      },
      onError: (error) => toast.error(errorMessage(error)),
    });
  }

  function openDialog() {
    setDraft(current);
    setOpen(true);
  }

  return (
    <section aria-labelledby="reflection-title" className="surface p-5">
      <h2 id="reflection-title" className="text-sm font-semibold">
        Como está seu dia?
      </h2>
      <div className="mt-3 grid grid-cols-5 gap-1.5">
        {(Object.keys(MOODS) as Mood[]).map((mood) => {
          const { icon: Icon, tone } = MOODS[mood];
          const active = current.mood === mood;
          return (
            <button
              key={mood}
              type="button"
              aria-pressed={active}
              disabled={save.isPending}
              title={MOOD_LABELS[mood]}
              style={{ '--tone': tone } as React.CSSProperties}
              // Um toque grava o humor sem mexer no que já foi escrito; tocar de novo desmarca.
              onClick={() => persist({ ...current, mood: active ? null : mood }, 'Humor registrado')}
              className={cn(
                'flex aspect-square items-center justify-center rounded-2xl border transition-all hover:-translate-y-0.5 hover:text-[var(--tone)]',
                active
                  ? 'border-[var(--tone)] bg-[color-mix(in_oklab,var(--tone)_22%,transparent)] text-[var(--tone)] shadow-[0_8px_18px_-10px_var(--tone)]'
                  : 'border-border/60 text-muted-foreground',
              )}
            >
              <Icon className="size-6" aria-hidden />
              <span className="sr-only">{MOOD_LABELS[mood]}</span>
            </button>
          );
        })}
      </div>
      <p className="mt-2 text-center text-xs text-muted-foreground">
        {current.mood ? MOOD_LABELS[current.mood] : 'Dias difíceis continuam sendo dias válidos.'}
      </p>

      {current.learned ? (
        <p className="mt-3 line-clamp-3 border-l-2 border-primary/50 pl-3 text-sm">{current.learned}</p>
      ) : null}
      <Button variant="outline" size="sm" className="mt-3 w-full" onClick={openDialog}>
        <NotebookPen aria-hidden />
        {written ? 'Editar reflexão' : 'Escrever sobre o dia'}
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Encerrar o dia</DialogTitle>
            <DialogDescription>Escreva só o que fizer sentido. Nada aqui é nota.</DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              persist(draft, 'Reflexão salva', () => setOpen(false));
            }}
            className="space-y-4"
          >
            {QUESTIONS.map(({ key, label }) => (
              <div key={key} className="space-y-1.5">
                <Label htmlFor={`reflection-${key}`}>{label}</Label>
                <Textarea
                  id={`reflection-${key}`}
                  rows={2}
                  value={draft[key]}
                  maxLength={4000}
                  onChange={(e) => setDraft({ ...draft, [key]: e.target.value })}
                />
              </div>
            ))}
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={save.isPending}>
                {save.isPending ? 'Salvando…' : 'Salvar reflexão'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  );
}
