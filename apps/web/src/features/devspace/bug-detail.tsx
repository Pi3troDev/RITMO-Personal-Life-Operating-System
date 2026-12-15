import type { DevBug } from '@ritmo/shared';
import { ArrowLeft, Check, Copy, FolderKanban, Pencil } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { useProjects } from '@/features/projects/api';
import { formatShortDate, fromDateKey } from '@/lib/dates';
import { Chips } from './chips';

function CodeBlock({ code, language }: { code: string; language: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      toast.success('Código copiado.');
    } catch {
      toast.error('Não deu para copiar. Selecione o texto e copie à mão.');
    }
  }

  return (
    <figure className="overflow-hidden rounded-xl border bg-muted/40">
      <figcaption className="flex items-center justify-between gap-2 border-b py-1 pr-1 pl-3 text-xs text-muted-foreground">
        {language || 'Código'}
        <Button variant="ghost" size="sm" onClick={() => void copy()} aria-label="Copiar o código">
          {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
          {copied ? 'Copiado' : 'Copiar'}
        </Button>
      </figcaption>
      {/* `tabIndex` deixa quem usa teclado rolar um código largo. */}
      <pre tabIndex={0} className="max-h-96 overflow-auto p-3 text-xs leading-relaxed scrollbar-thin">
        <code className="font-mono">{code}</code>
      </pre>
    </figure>
  );
}

function Section({ title, text, empty }: { title: string; text: string; empty: string }) {
  return (
    <section className="space-y-1">
      <h3 className="text-sm font-semibold">{title}</h3>
      {text ? (
        <p className="text-sm break-words whitespace-pre-wrap">{text}</p>
      ) : (
        <p className="text-sm text-muted-foreground">{empty}</p>
      )}
    </section>
  );
}

export function BugDetail({
  bug,
  onBack,
  onEdit,
}: {
  bug: DevBug;
  onBack: () => void;
  onEdit: () => void;
}) {
  const projects = useProjects();
  const project = projects.data?.find((p) => p.id === bug.projectId);

  return (
    <article className="surface max-w-3xl space-y-5 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button variant="ghost" onClick={onBack}>
          <ArrowLeft aria-hidden /> Todos os bugs
        </Button>
        <Button variant="outline" onClick={onEdit}>
          <Pencil aria-hidden /> Editar
        </Button>
      </div>
      <header className="space-y-2">
        <h2 className="text-xl font-semibold break-words">{bug.title}</h2>
        <p className="text-xs text-muted-foreground">
          {bug.solvedOn
            ? `Resolvido em ${formatShortDate(fromDateKey(bug.solvedOn))}`
            : 'Ainda sem data de solução'}
        </p>
        <Chips label="Etiquetas" items={bug.tags} />
        {project ? (
          <Link
            to={`/projetos/${project.id}`}
            className="inline-flex min-h-10 items-center gap-1.5 text-sm underline underline-offset-4"
          >
            <FolderKanban className="size-4" aria-hidden />
            {project.name}
          </Link>
        ) : null}
      </header>
      <Section title="Problema" text={bug.problem} empty="Sem descrição." />
      <Section title="Causa" text={bug.cause} empty="Causa ainda não anotada." />
      <Section title="Solução" text={bug.solution} empty="Solução ainda não anotada." />
      {bug.code ? <CodeBlock code={bug.code} language={bug.language} /> : null}
    </article>
  );
}
