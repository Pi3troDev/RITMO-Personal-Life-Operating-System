import { devIdeaInputSchema, type DevIdea } from '@ritmo/shared';
import { FolderKanban, Lightbulb, Pencil, Plus, Rocket } from 'lucide-react';
import { useRef, useState } from 'react';
import { Link } from 'react-router';
import { toast } from 'sonner';
import { paletteTone } from '@/components/shared/palette';
import { EmptyState, ErrorState, RowsSkeleton } from '@/components/shared/states';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useCreateProject } from '@/features/projects/api';
import { Field, FormDialog } from '@/features/studies/form-dialog';
import { errorMessage } from '@/lib/http';
import { useDeleteIdea, useIdeas, useSaveIdea } from './api';
import { Chips } from './chips';
import { ideaInput, parseList } from './summary';

/** O limite do nome de um projeto é menor que o do nome de uma ideia. */
const PROJECT_NAME_MAX = 100;

const fail = (e: unknown) => toast.error(errorMessage(e));

function IdeaDialog({ idea, onClose }: { idea: DevIdea | null; onClose: () => void }) {
  const [title, setTitle] = useState(idea?.title ?? '');
  const [description, setDescription] = useState(idea?.description ?? '');
  const [stack, setStack] = useState(idea?.stack.join(', ') ?? '');
  const [error, setError] = useState<string | null>(null);
  const save = useSaveIdea();
  const remove = useDeleteIdea();

  const change = (set: (value: string) => void) => (e: { target: { value: string } }) => {
    set(e.target.value);
    setError(null);
  };

  function submit() {
    const parsed = devIdeaInputSchema.safeParse({
      title,
      description,
      stack: parseList(stack),
      projectId: idea?.projectId ?? null,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Dados inválidos.');
      return;
    }
    save.mutate(
      { id: idea?.id, input: parsed.data },
      {
        onSuccess: () => {
          toast.success('Ideia guardada.');
          onClose();
        },
        onError: fail,
      },
    );
  }

  return (
    <FormDialog
      title={idea ? 'Editar ideia' : 'Nova ideia'}
      description="Não precisa estar pronta. Guarde antes que fuja."
      color="amber"
      submitLabel="Salvar"
      busy={save.isPending}
      error={error}
      deleteLabel="Excluir a ideia"
      onDelete={
        idea ? () => remove.mutate(idea.id, { onSuccess: onClose, onError: fail }) : undefined
      }
      onClose={onClose}
      onSubmit={submit}
    >
      <Field label="Nome" htmlFor="idea-title">
        <Input id="idea-title" maxLength={120} value={title} onChange={change(setTitle)} />
      </Field>
      <Field label="Descrição (opcional)" htmlFor="idea-description">
        <Textarea
          id="idea-description"
          maxLength={2000}
          value={description}
          onChange={change(setDescription)}
        />
      </Field>
      <Field label="Tecnologias, separadas por vírgula (até 10)" htmlFor="idea-stack">
        <Input
          id="idea-stack"
          placeholder="Java, React, SQS"
          value={stack}
          onChange={change(setStack)}
        />
      </Field>
    </FormDialog>
  );
}

function IdeaCard({ idea, onEdit }: { idea: DevIdea; onEdit: () => void }) {
  const createProject = useCreateProject();
  const save = useSaveIdea();
  // Se o vínculo falhar depois de o projeto nascer, tentar de novo não cria outro.
  const created = useRef<string>(null);
  const busy = createProject.isPending || save.isPending;

  async function turnIntoProject() {
    try {
      created.current ??= (
        await createProject.mutateAsync({
          name: idea.title.slice(0, PROJECT_NAME_MAX),
          description: idea.description || null,
        })
      ).id;
      await save.mutateAsync({ id: idea.id, input: ideaInput(idea, { projectId: created.current }) });
      toast.success(`${idea.title} virou um projeto.`);
    } catch (e) {
      fail(e);
    }
  }

  return (
    <li className="surface flex flex-col gap-3 p-4" style={paletteTone('amber')}>
      <div className="flex items-start gap-2">
        <h2 className="min-w-0 flex-1 font-semibold break-words">{idea.title}</h2>
        <Button
          variant="ghost"
          size="icon"
          className="max-lg:size-11"
          aria-label={`Editar ${idea.title}`}
          onClick={onEdit}
        >
          <Pencil aria-hidden />
        </Button>
      </div>
      {idea.description ? (
        <p className="line-clamp-4 text-sm break-words whitespace-pre-wrap text-muted-foreground">
          {idea.description}
        </p>
      ) : null}
      <Chips label="Tecnologias" items={idea.stack} />
      <div className="mt-auto pt-1">
        {idea.projectId ? (
          <Button asChild variant="outline" className="w-full">
            <Link to={`/projetos/${idea.projectId}`} aria-label={`Ver o projeto de ${idea.title}`}>
              <FolderKanban aria-hidden /> Ver projeto
            </Link>
          </Button>
        ) : (
          <Button
            variant="outline"
            className="w-full"
            disabled={busy}
            aria-label={`Virar projeto: ${idea.title}`}
            onClick={() => void turnIntoProject()}
          >
            <Rocket aria-hidden /> {busy ? 'Criando…' : 'Virar projeto'}
          </Button>
        )}
      </div>
    </li>
  );
}

export function IdeasView() {
  const ideas = useIdeas();
  // `undefined`: fechado. `null`: criando.
  const [editing, setEditing] = useState<DevIdea | null>();

  if (ideas.isError) return <ErrorState error={ideas.error} onRetry={() => void ideas.refetch()} />;
  if (!ideas.data) return <RowsSkeleton rows={3} />;

  const create = (
    <Button onClick={() => setEditing(null)}>
      <Plus aria-hidden /> Nova ideia
    </Button>
  );

  return (
    <div className="space-y-4">
      {ideas.data.length === 0 ? (
        <EmptyState
          icon={Lightbulb}
          title="Nenhuma ideia guardada"
          description="Um app que você queria que existisse já é um bom começo."
          action={create}
        />
      ) : (
        <>
          <div className="flex justify-end">{create}</div>
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {ideas.data.map((idea) => (
              <IdeaCard key={idea.id} idea={idea} onEdit={() => setEditing(idea)} />
            ))}
          </ul>
        </>
      )}
      {editing !== undefined ? (
        <IdeaDialog idea={editing} onClose={() => setEditing(undefined)} />
      ) : null}
    </div>
  );
}
