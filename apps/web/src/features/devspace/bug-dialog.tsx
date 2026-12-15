import { devBugInputSchema, type DevBug } from '@ritmo/shared';
import { ShieldAlert } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useProjects } from '@/features/projects/api';
import { DATE_MIN, Field, FormDialog, NativeSelect } from '@/features/studies/form-dialog';
import { errorMessage } from '@/lib/http';
import { useDeleteBug, useSaveBug } from './api';
import { parseList } from './summary';

const LANGUAGES = ['Java', 'TypeScript', 'JavaScript', 'SQL', 'CSS', 'HTML', 'Bash', 'YAML', 'JSON'];

/** `bug: null` cria um registro. */
export function BugDialog({
  bug,
  onClose,
  onSaved,
  onDeleted,
}: {
  bug: DevBug | null;
  onClose: () => void;
  onSaved?: (saved: DevBug) => void;
  onDeleted?: () => void;
}) {
  const [title, setTitle] = useState(bug?.title ?? '');
  const [problem, setProblem] = useState(bug?.problem ?? '');
  const [cause, setCause] = useState(bug?.cause ?? '');
  const [solution, setSolution] = useState(bug?.solution ?? '');
  const [code, setCode] = useState(bug?.code ?? '');
  const [language, setLanguage] = useState(bug?.language ?? '');
  const [tags, setTags] = useState(bug?.tags.join(', ') ?? '');
  const [projectId, setProjectId] = useState(bug?.projectId ?? '');
  const [solvedOn, setSolvedOn] = useState(bug?.solvedOn ?? '');
  const [error, setError] = useState<string | null>(null);
  const projects = useProjects();
  const save = useSaveBug();
  const remove = useDeleteBug();
  const fail = (e: unknown) => toast.error(errorMessage(e));

  const change = (set: (value: string) => void) => (e: { target: { value: string } }) => {
    set(e.target.value);
    setError(null);
  };

  function submit() {
    const parsed = devBugInputSchema.safeParse({
      title,
      problem,
      cause,
      solution,
      code,
      language,
      tags: parseList(tags),
      projectId: projectId || null,
      solvedOn: solvedOn || null,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Dados inválidos.');
      return;
    }
    save.mutate(
      { id: bug?.id, input: parsed.data },
      {
        onSuccess: (saved) => {
          toast.success('Bug salvo no diário.');
          onSaved?.(saved);
          onClose();
        },
        onError: fail,
      },
    );
  }

  return (
    <FormDialog
      title={bug ? 'Editar bug' : 'Registrar bug'}
      description="Escreva como se fosse explicar para você daqui a seis meses."
      color="coral"
      submitLabel="Salvar"
      busy={save.isPending}
      error={error}
      deleteLabel="Excluir o registro"
      onDelete={
        bug
          ? () =>
              remove.mutate(bug.id, {
                onSuccess: () => {
                  onDeleted?.();
                  onClose();
                },
                onError: fail,
              })
          : undefined
      }
      onClose={onClose}
      onSubmit={submit}
    >
      <p className="flex items-start gap-2 rounded-lg border border-[var(--amber)] p-3 text-sm">
        <ShieldAlert className="size-4 shrink-0 text-[var(--amber)]" aria-hidden />
        Não cole senhas, chaves de acesso ou tokens, nem dentro do código ou do log.
      </p>
      <Field label="Título" htmlFor="bug-title">
        <Input
          id="bug-title"
          maxLength={160}
          placeholder="Ex.: Login voltava 403 depois do deploy"
          value={title}
          onChange={change(setTitle)}
        />
      </Field>
      <Field label="Qual foi o problema" htmlFor="bug-problem">
        <Textarea id="bug-problem" maxLength={4000} value={problem} onChange={change(setProblem)} />
      </Field>
      <Field label="Causa (opcional)" htmlFor="bug-cause">
        <Textarea id="bug-cause" maxLength={4000} value={cause} onChange={change(setCause)} />
      </Field>
      <Field label="Solução (opcional)" htmlFor="bug-solution">
        <Textarea
          id="bug-solution"
          maxLength={4000}
          value={solution}
          onChange={change(setSolution)}
        />
      </Field>
      <Field label="Trecho de código (opcional)" htmlFor="bug-code">
        <Textarea
          id="bug-code"
          maxLength={8000}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          className="max-h-64 font-mono"
          value={code}
          onChange={change(setCode)}
        />
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Linguagem (opcional)" htmlFor="bug-language">
          <Input
            id="bug-language"
            maxLength={30}
            list="bug-languages"
            value={language}
            onChange={change(setLanguage)}
          />
          <datalist id="bug-languages">
            {LANGUAGES.map((name) => (
              <option key={name} value={name} />
            ))}
          </datalist>
        </Field>
        <Field label="Resolvido em (opcional)" htmlFor="bug-solved">
          <Input
            id="bug-solved"
            type="date"
            min={DATE_MIN}
            value={solvedOn}
            onChange={change(setSolvedOn)}
          />
        </Field>
      </div>
      <Field label="Etiquetas, separadas por vírgula (até 8)" htmlFor="bug-tags">
        <Input id="bug-tags" placeholder="spring, cors" value={tags} onChange={change(setTags)} />
      </Field>
      <Field label="Projeto (opcional)" htmlFor="bug-project">
        <NativeSelect id="bug-project" value={projectId} onChange={change(setProjectId)}>
          <option value="">Nenhum</option>
          {/* Enquanto a lista não chega, o vínculo atual não pode se perder. */}
          {bug?.projectId && !projects.data?.some((p) => p.id === bug.projectId) ? (
            <option value={bug.projectId}>Projeto atual</option>
          ) : null}
          {projects.data?.map((project) => (
            <option key={project.id} value={project.id}>
              {project.name}
            </option>
          ))}
        </NativeSelect>
      </Field>
    </FormDialog>
  );
}
