import {
  SKILL_AREA_LABELS,
  SKILL_AREAS,
  SKILL_STATUS_LABELS,
  SKILL_STATUSES,
  type SkillArea,
  type SkillStatus,
} from '@ritmo/shared';
import {
  BookOpen,
  Check,
  Circle,
  Cloud,
  GraduationCap,
  MonitorSmartphone,
  Pencil,
  Plus,
  Server,
  Wrench,
  type LucideIcon,
} from 'lucide-react';
import { useState, type CSSProperties } from 'react';
import { Link } from 'react-router';
import { toast } from 'sonner';
import { paletteTone } from '@/components/shared/palette';
import { ProgressBar, ProgressRing } from '@/components/shared/progress';
import { ErrorState, RowsSkeleton } from '@/components/shared/states';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { errorMessage } from '@/lib/http';
import { cn } from '@/lib/utils';
import { isPendingId, useMarkSkill, useSkills, useWantToStudy } from './api';
import { AREA_COLORS } from './catalog';
import { SkillDialog } from './skill-dialog';
import { OWN_GROUP, skillMap, skillStats, type SkillGroup, type SkillNode } from './summary';

const AREA_ICONS: Record<SkillArea, LucideIcon> = {
  backend: Server,
  frontend: MonitorSmartphone,
  aws: Cloud,
  tools: Wrench,
};

/** Cada situação tem ícone, contorno e texto, para não depender só de cor. */
const STATUS_STYLES: Record<SkillStatus, { icon: LucideIcon; node: string; badge: string }> = {
  not_started: {
    icon: Circle,
    node: 'border-dashed border-foreground/25 bg-card/60',
    badge: 'bg-muted text-muted-foreground',
  },
  studying: {
    icon: BookOpen,
    node: 'border-[var(--tone)] bg-[color-mix(in_oklab,var(--tone)_10%,var(--card))]',
    badge: 'bg-[color-mix(in_oklab,var(--tone)_24%,transparent)] text-[var(--tone)]',
  },
  known: {
    icon: Check,
    node: 'border-[var(--tone)] bg-[color-mix(in_oklab,var(--tone)_24%,var(--card))] font-semibold shadow-[0_8px_22px_-14px_var(--tone)]',
    badge: 'bg-[var(--tone)] text-background',
  },
};

interface NodeActions {
  mark: (node: SkillNode, status: SkillStatus) => void;
  study: (node: SkillNode) => void;
  edit: (node: SkillNode) => void;
}

function Node({ node, actions }: { node: SkillNode; actions: NodeActions }) {
  const { icon: Icon, node: nodeStyle, badge } = STATUS_STYLES[node.status];
  const pending = !!node.record && isPendingId(node.record.id);
  return (
    <li className="relative pl-4 before:absolute before:top-1/2 before:left-0 before:w-4 before:border-t-2 before:border-[color-mix(in_oklab,var(--tone)_35%,transparent)]">
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label={`${node.name}: ${SKILL_STATUS_LABELS[node.status]}`}
          aria-busy={pending}
          className={cn(
            'flex min-h-12 w-full items-center gap-2.5 rounded-xl border px-2.5 py-1.5 text-left text-sm transition-transform outline-none hover:-translate-y-0.5 focus-visible:ring-3 focus-visible:ring-ring/50',
            nodeStyle,
          )}
        >
          <span
            className={cn('flex size-7 shrink-0 items-center justify-center rounded-full', badge)}
          >
            <Icon className="size-4" aria-hidden />
          </span>
          <span className="min-w-0 flex-1 break-words">
            {node.name}
            <span className="block text-2xs font-normal text-muted-foreground">
              {SKILL_STATUS_LABELS[node.status]}
            </span>
          </span>
        </DropdownMenuTrigger>
        {/* Fundo sólido: o vidro dos menus deixa o mapa de trás se misturar com as opções. O `!` é
            preciso porque a regra do vidro fica fora das camadas do Tailwind. */}
        <DropdownMenuContent align="start" className="w-auto min-w-56 bg-popover!">
          <DropdownMenuLabel>{node.name}</DropdownMenuLabel>
          <DropdownMenuRadioGroup
            value={node.status}
            onValueChange={(value) => actions.mark(node, value as SkillStatus)}
          >
            {SKILL_STATUSES.map((status) => (
              <DropdownMenuRadioItem
                key={status}
                value={status}
                disabled={pending}
                className="max-lg:min-h-11"
              >
                {SKILL_STATUS_LABELS[status]}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
          <DropdownMenuSeparator />
          <DropdownMenuItem className="gap-2 max-lg:min-h-11" onSelect={() => actions.study(node)}>
            <GraduationCap aria-hidden /> Quero estudar
          </DropdownMenuItem>
          {node.own ? (
            <DropdownMenuItem
              className="gap-2 max-lg:min-h-11"
              disabled={pending}
              onSelect={() => actions.edit(node)}
            >
              <Pencil aria-hidden /> Editar ou excluir
            </DropdownMenuItem>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>
    </li>
  );
}

function Branch({ group, actions }: { group: SkillGroup; actions: NodeActions }) {
  const { known, total } = skillStats(group.nodes);
  return (
    <section
      aria-label={group.name}
      className="tinted p-4"
      style={{ '--grain': '20%' } as CSSProperties}
    >
      <h3 className="flex items-center justify-between gap-2 font-semibold">
        <span className="rounded-full bg-[color-mix(in_oklab,var(--tone)_22%,transparent)] px-3 py-1 text-sm">
          {group.name}
        </span>
        <span className="text-xs font-normal text-muted-foreground tabular">
          {group.name === OWN_GROUP ? total : `${known} de ${total}`}
        </span>
      </h3>
      {/* A linha vertical é o galho; cada habilidade sai dele. */}
      <ul className="mt-1 ml-3 space-y-2 border-l-2 border-[color-mix(in_oklab,var(--tone)_35%,transparent)] pt-2">
        {group.nodes.map((node) => (
          <Node key={node.key} node={node} actions={actions} />
        ))}
      </ul>
    </section>
  );
}

/** O mapa de habilidades: um resumo por área e, abaixo, os galhos da área escolhida. */
export function SkillsView() {
  const skills = useSkills();
  const mark = useMarkSkill();
  const study = useWantToStudy();
  const [area, setArea] = useState<SkillArea>('backend');
  // `undefined`: fechado. `null`: criando.
  const [editing, setEditing] = useState<SkillNode | null>();
  const fail = (e: unknown) => toast.error(errorMessage(e));

  if (skills.isError) {
    return <ErrorState error={skills.error} onRetry={() => void skills.refetch()} />;
  }
  if (!skills.data) return <RowsSkeleton rows={4} />;

  const maps = Object.fromEntries(
    SKILL_AREAS.map((a) => [a, skillMap(a, skills.data)]),
  ) as Record<SkillArea, SkillGroup[]>;
  const stats = (a: SkillArea) => skillStats(maps[a].flatMap((g) => g.nodes));
  const current = stats(area);

  const actions: NodeActions = {
    mark(node, status) {
      if (status === node.status) return;
      // Item do catálogo que volta ao começo não precisa ficar guardado.
      const forget = status === 'not_started' && node.record && !node.own;
      mark.mutate(
        {
          id: node.record?.id,
          input: forget
            ? null
            : { catalogKey: node.catalogKey, area: node.area, name: node.name, status },
        },
        { onError: fail },
      );
    },
    study(node) {
      study.mutate(
        { area: node.area, name: node.name },
        {
          onSuccess: ({ added, track }) =>
            toast.success(
              added
                ? `${node.name} entrou no plano de estudos, na trilha ${track}.`
                : `${node.name} já está no plano, na trilha ${track}.`,
            ),
          onError: fail,
        },
      );
    },
    edit: setEditing,
  };

  return (
    <div className="space-y-5">
      <ul aria-label="Progresso por área" className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
        {SKILL_AREAS.map((a) => {
          const { known, total, studying, percent } = stats(a);
          const Icon = AREA_ICONS[a];
          return (
            <li key={a} style={paletteTone(AREA_COLORS[a])} className="flex">
              <button
                type="button"
                aria-pressed={a === area}
                onClick={() => setArea(a)}
                className={cn(
                  'tinted flex w-full flex-col items-center gap-3 p-3 text-center transition-transform hover:-translate-y-0.5 sm:flex-row sm:text-left',
                  a === area && 'ring-2 ring-[var(--tone)]',
                )}
              >
                <ProgressRing
                  value={percent / 100}
                  color="var(--tone)"
                  label={`${SKILL_AREA_LABELS[a]}: ${percent}%`}
                >
                  {percent}%
                </ProgressRing>
                <span className="min-w-0">
                  <span className="flex items-center justify-center gap-1.5 font-semibold sm:justify-start">
                    <Icon className="size-4 text-[var(--tone)]" aria-hidden />
                    {SKILL_AREA_LABELS[a]}
                  </span>
                  <span className="block text-xs text-muted-foreground tabular">
                    {known} de {total} · {studying} estudando
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <section
        aria-label={`Mapa de ${SKILL_AREA_LABELS[area]}`}
        style={paletteTone(AREA_COLORS[area])}
        className="space-y-4"
      >
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <div className="min-w-0 flex-1 basis-60 space-y-1.5">
            <h2 className="text-lg font-semibold">
              {SKILL_AREA_LABELS[area]}{' '}
              <span className="text-sm font-normal text-muted-foreground tabular">
                {current.known} de {current.total} dominadas
              </span>
            </h2>
            <ProgressBar
              value={current.percent}
              color="var(--tone)"
              label={`Progresso em ${SKILL_AREA_LABELS[area]}`}
            />
          </div>
          <Button asChild variant="ghost">
            <Link to="/estudos?visao=plano">Ver plano de estudos</Link>
          </Button>
          <Button variant="outline" onClick={() => setEditing(null)}>
            <Plus aria-hidden /> Habilidade própria
          </Button>
        </div>
        <p className="text-sm text-muted-foreground">
          Toque numa habilidade para marcar onde você está ou para mandá-la aos Estudos.
        </p>
        <div className="grid items-start gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {maps[area].map((group) => (
            <Branch key={group.name} group={group} actions={actions} />
          ))}
        </div>
      </section>

      {editing !== undefined ? (
        <SkillDialog area={area} skill={editing} onClose={() => setEditing(undefined)} />
      ) : null}
    </div>
  );
}
