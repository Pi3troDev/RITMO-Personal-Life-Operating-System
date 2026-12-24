import { Trash2 } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { ErrorState, RowsSkeleton } from '@/components/shared/states';
import { Button } from '@/components/ui/button';

/** Apagar pede um segundo clique; sair do botão desfaz. */
export function ConfirmDelete({ label, onConfirm }: { label: string; onConfirm: () => void }) {
  const [confirming, setConfirming] = useState(false);
  return (
    <Button
      type="button"
      variant={confirming ? 'destructive' : 'ghost'}
      size={confirming ? 'sm' : 'icon'}
      aria-label={confirming ? `Confirmar: ${label}` : label}
      onBlur={() => setConfirming(false)}
      onClick={() => (confirming ? onConfirm() : setConfirming(true))}
    >
      {confirming ? 'Apagar?' : <Trash2 aria-hidden />}
    </Button>
  );
}

/** Carregando, erro ou o conteúdo da consulta. */
export function Loaded<T>({
  query,
  children,
}: {
  query: { data: T | undefined; isError: boolean; error: unknown; refetch: () => unknown };
  children: (data: T) => ReactNode;
}) {
  if (query.data !== undefined) return <>{children(query.data)}</>;
  if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
  return <RowsSkeleton />;
}

export function Empty({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
      {children}
    </p>
  );
}

export function FieldError({ error }: { error: string | null }) {
  return error ? (
    <p role="alert" className="text-sm text-destructive">
      {error}
    </p>
  ) : null;
}
