import type { StudyTopic, StudyTrack } from '@ritmo/shared';
import { Check, Plus } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { paletteTone } from '@/components/shared/palette';
import { cn } from '@/lib/utils';
import { showError } from './actions';
import { useAddFromCatalog } from './api';
import { CATALOG, type CatalogArea, type CatalogTopic, type Level } from './catalog';
import { findTrack, hasTopic } from './summary';

const LEVEL_TONE: Record<Level, string> = {
  Começo: 'var(--primary)',
  Intermediário: 'var(--sky)',
  Avançado: 'var(--violet)',
};

/** Assuntos de programação para escolher. Um toque leva o tópico para o plano. */
export function CatalogView({ tracks, topics }: { tracks: StudyTrack[]; topics: StudyTopic[] }) {
  const [areaId, setAreaId] = useState(CATALOG[0]!.id);
  const add = useAddFromCatalog();
  const area = CATALOG.find((a) => a.id === areaId)!;
  const track = findTrack(tracks, area.name);

  const include = (chosen: CatalogArea, topic: CatalogTopic) =>
    add.mutate(
      { area: chosen, topic },
      {
        onSuccess: () => toast.success(`${topic.title} entrou no plano, na trilha ${chosen.name}.`),
        onError: showError,
      },
    );

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Escolha uma área. Ao adicionar um tópico, a trilha com o mesmo nome é criada se preciso.
      </p>
      <div role="group" aria-label="Áreas" className="flex flex-wrap gap-2">
        {CATALOG.map((option) => (
          <button
            key={option.id}
            type="button"
            aria-pressed={option.id === areaId}
            onClick={() => setAreaId(option.id)}
            style={paletteTone(option.color)}
            className={cn(
              'min-h-10 rounded-full border px-4 py-2 text-sm font-medium transition-colors',
              option.id === areaId
                ? 'border-[var(--tone)] bg-[color-mix(in_oklab,var(--tone)_24%,transparent)]'
                : 'hover:border-[var(--tone)]',
            )}
          >
            {option.name}
          </button>
        ))}
      </div>

      <section aria-label={area.name} style={paletteTone(area.color)}>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {area.topics.map((topic) => {
            const added = track ? hasTopic(topics, track.id, topic.title) : false;
            return (
              <li key={topic.title} className="tinted flex flex-col gap-2 p-4">
                <span
                  className="self-start rounded-full border px-2 py-0.5 text-2xs font-semibold"
                  style={{ color: LEVEL_TONE[topic.level], borderColor: LEVEL_TONE[topic.level] }}
                >
                  {topic.level}
                </span>
                <h2 className="font-semibold leading-snug">{topic.title}</h2>
                <p className="text-sm text-muted-foreground">{topic.why}</p>
                <button
                  type="button"
                  aria-label={
                    added ? `${topic.title} já está no plano` : `Adicionar ${topic.title} ao plano`
                  }
                  disabled={added || add.isPending}
                  onClick={() => include(area, topic)}
                  className="mt-auto inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[color-mix(in_oklab,var(--tone)_45%,transparent)] bg-card/70 text-sm font-medium enabled:hover:bg-[color-mix(in_oklab,var(--tone)_22%,transparent)] disabled:opacity-60"
                >
                  {added ? (
                    <>
                      <Check className="size-4 text-[var(--tone)]" strokeWidth={3} aria-hidden /> No
                      plano
                    </>
                  ) : (
                    <>
                      <Plus className="size-4" aria-hidden /> Adicionar ao plano
                    </>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
