import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type Announcements,
} from '@dnd-kit/core';
import {
  JOB_STATUS_LABELS,
  JOB_STATUSES,
  type DevJob,
  type JobStatus,
  type PaletteColor,
} from '@ritmo/shared';
import { useQueryClient } from '@tanstack/react-query';
import { Briefcase, ExternalLink, GripVertical, Pencil, Plus } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { hostOf, paletteTone } from '@/components/shared/palette';
import { EmptyState, ErrorState, RowsSkeleton } from '@/components/shared/states';
import { Button } from '@/components/ui/button';
import { NativeSelect } from '@/features/studies/form-dialog';
import { formatShortDate, fromDateKey } from '@/lib/dates';
import { errorMessage } from '@/lib/http';
import { cn } from '@/lib/utils';
import { useJobs, useSaveJob } from './api';
import { JobDialog } from './job-dialog';
import { jobInput } from './summary';

const STATUS_COLORS: Record<JobStatus, PaletteColor> = {
  wishlist: 'sky',
  applied: 'violet',
  interview: 'amber',
  offer: 'jade',
  rejected: 'gray',
};

function JobCard({
  job,
  onMove,
  onEdit,
}: {
  job: DevJob;
  onMove: (job: DevJob, status: JobStatus) => void;
  onEdit: () => void;
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, isDragging } =
    useDraggable({ id: job.id });
  const name = `${job.role} na ${job.company}`;
  // O servidor já recusa outros esquemas; aqui é a segunda tranca.
  const link = job.link && /^https?:\/\//i.test(job.link) ? job.link : null;

  return (
    <li
      ref={setNodeRef}
      style={
        transform ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` } : undefined
      }
      className={cn(
        'space-y-2 rounded-xl border bg-card p-3 shadow-sm',
        isDragging && 'relative z-20 shadow-lg ring-2 ring-[var(--tone)]',
      )}
    >
      <div className="flex items-center gap-1">
        <button
          type="button"
          ref={setActivatorNodeRef}
          className="-ml-1 flex size-8 shrink-0 cursor-grab touch-none items-center justify-center rounded-md text-muted-foreground hover:bg-muted max-lg:size-11"
          {...attributes}
          {...listeners}
          aria-label={`Arrastar ${name}`}
        >
          <GripVertical className="size-4" aria-hidden />
        </button>
        <Button
          variant="ghost"
          size="icon"
          className="ml-auto max-lg:size-11"
          aria-label={`Editar ${name}`}
          onClick={onEdit}
        >
          <Pencil aria-hidden />
        </Button>
      </div>
      {/* Em linha própria: a coluna é estreita e o nome precisa aparecer inteiro. */}
      <p className="text-xs break-words text-muted-foreground">{job.company}</p>
      <h3 className="text-sm font-semibold break-words">{job.role}</h3>
      {job.appliedOn ? (
        <p className="text-xs text-muted-foreground tabular">
          Candidatura em {formatShortDate(fromDateKey(job.appliedOn))}
        </p>
      ) : null}
      {job.notes ? (
        <p className="line-clamp-3 text-xs break-words whitespace-pre-wrap">{job.notes}</p>
      ) : null}
      {link ? (
        <a
          href={link}
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-h-8 items-center gap-1 text-xs underline underline-offset-4"
        >
          <ExternalLink className="size-3.5 shrink-0" aria-hidden />
          <span className="truncate">{hostOf(link) || 'Abrir vaga'}</span>
          <span className="sr-only"> (abre em nova aba)</span>
        </a>
      ) : null}
      <NativeSelect
        aria-label={`Situação de ${name}`}
        className="lg:text-xs"
        value={job.status}
        onChange={(e) => onMove(job, e.target.value as JobStatus)}
      >
        {JOB_STATUSES.map((status) => (
          <option key={status} value={status}>
            {JOB_STATUS_LABELS[status]}
          </option>
        ))}
      </NativeSelect>
    </li>
  );
}

function Column({
  status,
  jobs,
  onMove,
  onEdit,
}: {
  status: JobStatus;
  jobs: DevJob[];
  onMove: (job: DevJob, status: JobStatus) => void;
  onEdit: (job: DevJob) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: status });
  return (
    <section
      ref={setNodeRef}
      aria-label={JOB_STATUS_LABELS[status]}
      style={paletteTone(STATUS_COLORS[status])}
      className={cn(
        'flex w-[82vw] max-w-80 shrink-0 snap-start flex-col gap-2 rounded-2xl border bg-[color-mix(in_oklab,var(--tone)_8%,transparent)] p-2 sm:w-64 lg:w-auto lg:max-w-none lg:min-w-48 lg:flex-1',
        isOver && 'border-[var(--tone)] bg-[color-mix(in_oklab,var(--tone)_18%,transparent)]',
      )}
    >
      <h2 className="flex items-center gap-2 px-1 pt-1 text-sm font-semibold">
        <span className="size-2.5 shrink-0 rounded-full bg-[var(--tone)]" aria-hidden />
        <span className="min-w-0 flex-1">{JOB_STATUS_LABELS[status]}</span>
        <span className="text-xs font-normal text-muted-foreground tabular">{jobs.length}</span>
      </h2>
      {jobs.length === 0 ? (
        <p className="rounded-xl border border-dashed p-4 text-center text-xs text-muted-foreground">
          Nada aqui ainda.
        </p>
      ) : (
        <ul className="space-y-2">
          {jobs.map((job) => (
            <JobCard key={job.id} job={job} onMove={onMove} onEdit={() => onEdit(job)} />
          ))}
        </ul>
      )}
    </section>
  );
}

export function JobsView() {
  const jobs = useJobs();
  const save = useSaveJob();
  const queryClient = useQueryClient();
  // `undefined`: fechado. `null`: criando.
  const [editing, setEditing] = useState<DevJob | null>();
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 8 } }),
    useSensor(KeyboardSensor),
  );

  if (jobs.isError) return <ErrorState error={jobs.error} onRetry={() => void jobs.refetch()} />;
  if (!jobs.data) return <RowsSkeleton rows={3} />;
  const list = jobs.data;

  /** O cartão muda de coluna na hora; se o servidor recusar, a lista recarregada o devolve. */
  function move(job: DevJob, status: JobStatus) {
    if (job.status === status) return;
    queryClient.setQueryData<DevJob[]>(['dev', 'jobs'], (current) =>
      current?.map((j) => (j.id === job.id ? { ...j, status } : j)),
    );
    save.mutate(
      { id: job.id, input: jobInput(job, { status }) },
      { onError: (e) => toast.error(errorMessage(e)) },
    );
  }

  const company = (id: string | number) => list.find((j) => j.id === id)?.company ?? '';
  const column = (id: string | number) => JOB_STATUS_LABELS[id as JobStatus];
  const announcements: Announcements = {
    onDragStart: ({ active }) => `Vaga da ${company(active.id)} selecionada.`,
    onDragOver: ({ active, over }) =>
      over
        ? `Vaga da ${company(active.id)} sobre ${column(over.id)}.`
        : `Vaga da ${company(active.id)} fora das colunas.`,
    onDragEnd: ({ active, over }) =>
      over
        ? `Vaga da ${company(active.id)} solta em ${column(over.id)}.`
        : `Vaga da ${company(active.id)} solta.`,
    onDragCancel: ({ active }) => `Movimento da vaga da ${company(active.id)} cancelado.`,
  };
  const create = (
    <Button onClick={() => setEditing(null)}>
      <Plus aria-hidden /> Nova vaga
    </Button>
  );

  return (
    <div className="space-y-4">
      {list.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="Nenhuma vaga por aqui"
          description="Guarde as que interessam e acompanhe cada candidatura até a resposta."
          action={create}
        />
      ) : (
        <>
          <div className="flex justify-end">{create}</div>
          <DndContext
            sensors={sensors}
            accessibility={{
              announcements,
              screenReaderInstructions: {
                draggable:
                  'Para pegar a vaga, pressione espaço ou Enter. Use as setas para mover, espaço para soltar e Esc para cancelar. Também dá para mudar a situação pela lista do cartão.',
              },
            }}
            onDragEnd={({ active, over }) => {
              const job = list.find((j) => j.id === active.id);
              if (job && over) move(job, over.id as JobStatus);
            }}
          >
            <div className="-mx-4 flex snap-x scroll-px-4 items-start gap-3 overflow-x-auto px-4 pb-3 scrollbar-thin lg:mx-0 lg:snap-none lg:px-0">
              {JOB_STATUSES.map((status) => (
                <Column
                  key={status}
                  status={status}
                  jobs={list.filter((j) => j.status === status)}
                  onMove={move}
                  onEdit={setEditing}
                />
              ))}
            </div>
          </DndContext>
        </>
      )}
      {editing !== undefined ? (
        <JobDialog job={editing} onClose={() => setEditing(undefined)} />
      ) : null}
    </div>
  );
}
