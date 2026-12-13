import { cn } from '@/lib/utils';

export const TILE =
  'relative flex h-28 w-full min-w-0 flex-col items-center justify-center gap-1 overflow-hidden rounded-2xl border border-[color-mix(in_oklab,var(--tone)_32%,transparent)] bg-[radial-gradient(9rem_5rem_at_50%_0%,color-mix(in_oklab,var(--tone)_26%,transparent),transparent_75%),color-mix(in_oklab,var(--tone)_7%,var(--card))] px-2 text-center';

/** O miolo do atalho: a logo (ou a inicial), o nome e o site. */
export function ShortcutFace({ title, host, logo }: { title: string; host: string; logo?: string | null }) {
  return (
    <>
      <span
        aria-hidden
        className={cn(
          'mb-0.5 flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-xl text-lg font-semibold',
          logo
            ? 'bg-white p-1 shadow-sm'
            : 'bg-[color-mix(in_oklab,var(--tone)_24%,transparent)] text-[var(--tone)]',
        )}
      >
        {logo ? <img src={logo} alt="" className="size-full object-contain" /> : title.trim().charAt(0).toUpperCase() || '?'}
      </span>
      <span className="w-full truncate text-sm font-medium leading-tight">{title || 'Sem nome'}</span>
      <span className="w-full truncate text-2xs text-muted-foreground">{host}</span>
    </>
  );
}
