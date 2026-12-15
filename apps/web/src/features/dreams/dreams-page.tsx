import { DREAM_LIMITS, type Dream } from '@ritmo/shared';
import { Plus, Presentation, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/shared/page-header';
import { ErrorState } from '@/components/shared/states';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useGoals } from '@/features/goals/api';
import { errorMessage } from '@/lib/http';
import { toDreamInput, useDreams, useSaveDream } from './api';
import { Celebration } from './celebration';
import { DreamCard } from './dream-card';
import { DreamDialog } from './dream-dialog';
import { InspirationMode } from './inspiration-mode';

function EmptyWall({ onCreate }: { onCreate: () => void }) {
  return (
    <section
      aria-labelledby="empty-dreams-title"
      className="surface-hero flex flex-col items-center px-6 py-16 text-center"
    >
      <span className="flex size-16 items-center justify-center rounded-3xl bg-[color-mix(in_oklab,var(--violet)_22%,transparent)] text-[var(--violet)]">
        <Sparkles className="size-8" aria-hidden />
      </span>
      <h2 id="empty-dreams-title" className="mt-5 font-serif text-3xl leading-tight">
        O que você quer viver?
      </h2>
      <p className="mt-2 max-w-md text-sm text-muted-foreground">
        Coloque aqui o primeiro sonho, com uma foto e o porquê. Ela começa em preto e branco e ganha
        cor conforme você avança.
      </p>
      <Button onClick={onCreate} className="mt-6 h-11 px-5">
        <Plus aria-hidden /> Criar meu primeiro sonho
      </Button>
    </section>
  );
}

function WallSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-busy aria-label="Carregando">
      {Array.from({ length: 3 }, (_, i) => (
        <Skeleton key={i} className="aspect-[3/4] w-full rounded-2xl" />
      ))}
    </div>
  );
}

export function DreamsPage() {
  const { data, isPending, isError, error, refetch } = useDreams();
  const { data: goals } = useGoals();
  // `undefined`: fechado. `dream: null`: criando.
  const [form, setForm] = useState<{ dream: Dream | null }>();
  const [celebrating, setCelebrating] = useState<Dream>();
  const [inspiring, setInspiring] = useState(false);
  const save = useSaveDream();

  const dreams = data ?? [];
  const full = dreams.length >= DREAM_LIMITS.count;

  function achieve(dream: Dream) {
    save.mutate(
      { id: dream.id, input: { ...toDreamInput(dream), achieved: true } },
      {
        onSuccess: ({ dream: saved }) => setCelebrating(saved),
        onError: (e) => toast.error(errorMessage(e)),
      },
    );
  }

  return (
    <>
      <PageHeader
        title="Sonhos"
        description="Visão 2027: o que você quer viver, à vista."
        actions={
          dreams.length > 0 ? (
            <>
              <Button variant="outline" onClick={() => setInspiring(true)}>
                <Presentation aria-hidden /> Modo inspiração
              </Button>
              <Button onClick={() => setForm({ dream: null })} disabled={full}>
                <Plus aria-hidden /> Novo sonho
              </Button>
            </>
          ) : null
        }
      />
      {isPending ? <WallSkeleton /> : null}
      {isError ? <ErrorState error={error} onRetry={() => void refetch()} /> : null}

      {data && dreams.length === 0 ? <EmptyWall onCreate={() => setForm({ dream: null })} /> : null}
      {dreams.length > 0 ? (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {dreams.map((dream) => (
            <DreamCard
              key={dream.id}
              dream={dream}
              goalName={goals?.find((g) => g.id === dream.goalId)?.name}
              busy={save.isPending}
              onEdit={() => setForm({ dream })}
              onAchieve={() => achieve(dream)}
            />
          ))}
        </ul>
      ) : null}
      {full ? (
        <p className="mt-4 text-sm text-muted-foreground">
          O mural está cheio ({DREAM_LIMITS.count} sonhos). Apague um para criar outro.
        </p>
      ) : null}

      {form ? (
        <DreamDialog
          dream={form.dream}
          onClose={() => setForm(undefined)}
          onAchieved={setCelebrating}
        />
      ) : null}
      {celebrating ? (
        <Celebration
          // A lista traz a versão mais nova (inclusive a foto recém-enviada).
          dream={dreams.find((d) => d.id === celebrating.id) ?? celebrating}
          onClose={() => setCelebrating(undefined)}
        />
      ) : null}
      {inspiring && dreams.length > 0 ? (
        <InspirationMode dreams={dreams} onClose={() => setInspiring(false)} />
      ) : null}
    </>
  );
}
