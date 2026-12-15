import {
  CARD_KIND_LABELS,
  CARD_KINDS,
  CARD_STATUS_LABELS,
  CARD_STATUSES,
  cardStatus,
  type CardKind,
  type CardStatus,
  type EnglishCard,
} from '@ritmo/shared';
import { BookOpen, CheckCheck, Layers, ListPlus, Pencil, Plus, Search, Sparkles } from 'lucide-react';
import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { paletteTone } from '@/components/shared/palette';
import { EmptyState, ErrorState, RowsSkeleton } from '@/components/shared/states';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/features/studies/form-dialog';
import { todayKey } from '@/lib/dates';
import { cn } from '@/lib/utils';
import { useCards } from './api';
import { BulkDialog } from './bulk-dialog';
import { CardDialog } from './card-dialog';
import {
  allTags,
  cardCounts,
  dueLabel,
  filterCards,
  NO_FILTERS,
  type CardFilters,
} from './logic';
import { SpeakButton } from './speak-button';
import { stopSpeaking } from './speech';

const PAGE = 40;

/** Nos filtros, no plural: "Novos 5", "Dominados 7". */
const PILL_LABELS: Record<CardStatus, string> = {
  new: 'Novos',
  learning: 'Aprendendo',
  mastered: 'Dominados',
};

const STATUS_ICONS = { new: Sparkles, learning: BookOpen, mastered: CheckCheck } as const;

/** Cada situação tem ícone e texto, para não depender só da cor. */
const STATUS_TONES: Record<CardStatus, string> = {
  new: 'var(--sky)',
  learning: 'var(--amber)',
  mastered: 'var(--primary)',
};

function CardItem({
  card,
  today,
  onEdit,
}: {
  card: EnglishCard;
  today: string;
  onEdit: (card: EnglishCard) => void;
}) {
  const status = cardStatus(card);
  const Icon = STATUS_ICONS[status];
  return (
    <li
      className="rounded-xl border bg-card p-3 sm:p-4"
      style={{ '--tone': STATUS_TONES[status] } as CSSProperties}
    >
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h3 lang="en" className="text-base font-semibold break-words">
              {card.term}
            </h3>
            <Badge variant="outline">{CARD_KIND_LABELS[card.kind]}</Badge>
            <span className="inline-flex items-center gap-1 rounded-full bg-[color-mix(in_oklab,var(--tone)_20%,transparent)] px-2 py-0.5 text-xs font-medium">
              <Icon className="size-3" aria-hidden />
              {CARD_STATUS_LABELS[status]}
            </span>
          </div>
          <p className="text-sm break-words">{card.meaning}</p>
          {card.example ? (
            <p lang="en" className="border-l-2 border-[var(--tone)] pl-2.5 text-sm text-muted-foreground italic break-words">
              {card.example}
            </p>
          ) : null}
          {card.note ? (
            <p className="text-xs text-muted-foreground break-words">Nota: {card.note}</p>
          ) : null}
          {card.tags.length > 0 ? (
            <ul aria-label="Etiquetas" className="flex flex-wrap gap-1.5">
              {card.tags.map((tag) => (
                <li key={tag}>
                  <Badge variant="secondary">{tag}</Badge>
                </li>
              ))}
            </ul>
          ) : null}
          <p className="text-2xs text-muted-foreground">
            {card.lastReviewedOn
              ? `Próxima revisão: ${dueLabel(card.dueOn, today)}`
              : 'Ainda não revisado'}
          </p>
        </div>
        <div className="flex shrink-0 flex-col gap-1.5 sm:flex-row">
          <SpeakButton text={card.term} subject={card.term} />
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="max-lg:min-h-11"
            aria-label={`Editar: ${card.term}`}
            onClick={() => onEdit(card)}
          >
            <Pencil aria-hidden />
            <span className="max-sm:sr-only">Editar</span>
          </Button>
        </div>
      </div>
    </li>
  );
}

/** O vocabulário: busca, filtros, contagens e o cadastro dos cartões. */
export function CardsView() {
  const cards = useCards();
  const [filters, setFilters] = useState<CardFilters>(NO_FILTERS);
  const [shown, setShown] = useState(PAGE);
  // `undefined`: fechado. `null`: criando.
  const [editing, setEditing] = useState<EnglishCard | null>();
  const [bulk, setBulk] = useState(false);
  const today = todayKey();

  // Não deixa a voz tocando se a pessoa sair da tela.
  useEffect(() => stopSpeaking, []);

  const data = cards.data;
  const counts = useMemo(() => (data ? cardCounts(data, today) : null), [data, today]);
  const tags = useMemo(() => (data ? allTags(data) : []), [data]);
  const visible = useMemo(() => (data ? filterCards(data, filters) : []), [data, filters]);

  if (cards.isError) return <ErrorState error={cards.error} onRetry={() => void cards.refetch()} />;
  if (!data || !counts) return <RowsSkeleton rows={5} />;

  const change = (patch: Partial<CardFilters>) => {
    setFilters((f) => ({ ...f, ...patch }));
    setShown(PAGE);
  };
  const filtering = filters.query !== '' || filters.kind !== '' || filters.status !== '' || filters.tag !== '';

  const actions = (
    <div className="flex flex-wrap gap-2">
      <Button className="max-lg:min-h-11" onClick={() => setEditing(null)}>
        <Plus aria-hidden /> Novo cartão
      </Button>
      <Button variant="outline" className="max-lg:min-h-11" onClick={() => setBulk(true)}>
        <ListPlus aria-hidden /> Adicionar vários
      </Button>
    </div>
  );

  return (
    <div className="space-y-4" style={paletteTone('pink')}>
      {data.length === 0 ? (
        <EmptyState
          icon={Layers}
          title="Seu vocabulário está vazio"
          description="Guarde as palavras e expressões que você encontra. O RITMO avisa quando é hora de revisar cada uma."
          action={actions}
        />
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div role="group" aria-label="Filtrar por situação" className="flex flex-wrap gap-2">
              <StatusPill
                label="Todos"
                count={counts.total}
                active={filters.status === ''}
                onClick={() => change({ status: '' })}
              />
              {CARD_STATUSES.map((status) => (
                <StatusPill
                  key={status}
                  label={PILL_LABELS[status]}
                  count={counts[status]}
                  active={filters.status === status}
                  onClick={() => change({ status: filters.status === status ? '' : status })}
                />
              ))}
            </div>
            {actions}
          </div>

          <p className="text-sm text-muted-foreground" aria-live="polite">
            {counts.dueToday === 0
              ? 'Nenhum cartão vence hoje.'
              : `${counts.dueToday} ${counts.dueToday === 1 ? 'cartão vence' : 'cartões vencem'} hoje.`}
          </p>

          <div className="grid gap-2 sm:grid-cols-[1fr_11rem_11rem]">
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-2.5 z-10 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden
              />
              <Input
                type="search"
                aria-label="Buscar cartões"
                placeholder="Buscar palavra, significado ou exemplo"
                className="pl-8 max-lg:h-11 max-lg:text-base"
                value={filters.query}
                onChange={(e) => change({ query: e.target.value })}
              />
            </div>
            <NativeSelect
              aria-label="Filtrar por tipo"
              value={filters.kind}
              onChange={(e) => change({ kind: e.target.value as CardKind | '' })}
            >
              <option value="">Todos os tipos</option>
              {CARD_KINDS.map((k) => (
                <option key={k} value={k}>
                  {CARD_KIND_LABELS[k]}
                </option>
              ))}
            </NativeSelect>
            <NativeSelect
              aria-label="Filtrar por etiqueta"
              value={filters.tag}
              disabled={tags.length === 0}
              onChange={(e) => change({ tag: e.target.value })}
            >
              <option value="">{tags.length === 0 ? 'Sem etiquetas' : 'Todas as etiquetas'}</option>
              {tags.map((tag) => (
                <option key={tag} value={tag}>
                  {tag}
                </option>
              ))}
            </NativeSelect>
          </div>

          {visible.length === 0 ? (
            <EmptyState
              icon={Search}
              title="Nenhum cartão com esses filtros"
              description="Tente outra busca ou limpe os filtros."
              action={
                filtering ? (
                  <Button variant="outline" onClick={() => change(NO_FILTERS)}>
                    Limpar filtros
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <>
              <p className="text-xs text-muted-foreground" aria-live="polite">
                {filtering
                  ? `${visible.length} de ${data.length} cartões`
                  : `${data.length} ${data.length === 1 ? 'cartão' : 'cartões'}`}
              </p>
              <ul aria-label="Cartões de vocabulário" className="space-y-2.5">
                {visible.slice(0, shown).map((card) => (
                  <CardItem key={card.id} card={card} today={today} onEdit={setEditing} />
                ))}
              </ul>
              {visible.length > shown ? (
                <div className="flex justify-center">
                  <Button variant="outline" onClick={() => setShown((n) => n + PAGE)}>
                    Mostrar mais ({visible.length - shown})
                  </Button>
                </div>
              ) : null}
            </>
          )}
        </>
      )}

      {editing !== undefined ? <CardDialog card={editing} onClose={() => setEditing(undefined)} /> : null}
      {bulk ? <BulkDialog existingTerms={data.map((c) => c.term)} onClose={() => setBulk(false)} /> : null}
    </div>
  );
}

function StatusPill({
  label,
  count,
  active,
  onClick,
}: {
  label: string;
  count: number;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 text-sm outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 max-lg:min-h-11',
        active
          ? 'border-[var(--tone)] bg-[color-mix(in_oklab,var(--tone)_20%,var(--card))] font-semibold'
          : 'border-border bg-card hover:border-[var(--tone)]',
      )}
    >
      {label}
      <span className="tabular text-xs text-muted-foreground">{count}</span>
    </button>
  );
}
