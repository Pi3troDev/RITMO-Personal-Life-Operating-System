import {
  devJobInputSchema,
  JOB_STATUS_LABELS,
  JOB_STATUSES,
  type DevJob,
  type JobStatus,
} from '@ritmo/shared';
import { useState } from 'react';
import { toast } from 'sonner';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { normalizeUrl } from '@/features/day/url';
import { DATE_MIN, Field, FormDialog, NativeSelect } from '@/features/studies/form-dialog';
import { errorMessage } from '@/lib/http';
import { useDeleteJob, useSaveJob } from './api';

/** `job: null` cria uma vaga. */
export function JobDialog({ job, onClose }: { job: DevJob | null; onClose: () => void }) {
  const [company, setCompany] = useState(job?.company ?? '');
  const [role, setRole] = useState(job?.role ?? '');
  const [link, setLink] = useState(job?.link ?? '');
  const [status, setStatus] = useState<JobStatus>(job?.status ?? 'wishlist');
  const [appliedOn, setAppliedOn] = useState(job?.appliedOn ?? '');
  const [notes, setNotes] = useState(job?.notes ?? '');
  const [error, setError] = useState<string | null>(null);
  const save = useSaveJob();
  const remove = useDeleteJob();
  const fail = (e: unknown) => toast.error(errorMessage(e));

  const change = (set: (value: string) => void) => (e: { target: { value: string } }) => {
    set(e.target.value);
    setError(null);
  };

  function submit() {
    const parsed = devJobInputSchema.safeParse({
      company,
      role,
      // "empresa.com/vaga" sem o "https://" é o que se costuma digitar.
      link: link.trim() ? normalizeUrl(link) : null,
      status,
      appliedOn: appliedOn || null,
      notes,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Dados inválidos.');
      return;
    }
    save.mutate(
      { id: job?.id, input: parsed.data },
      {
        onSuccess: () => {
          toast.success('Vaga salva.');
          onClose();
        },
        onError: fail,
      },
    );
  }

  return (
    <FormDialog
      title={job ? 'Editar vaga' : 'Nova vaga'}
      description="Guarde onde você quer trabalhar e em que pé está."
      color="violet"
      submitLabel="Salvar"
      busy={save.isPending}
      error={error}
      deleteLabel="Excluir a vaga"
      onDelete={job ? () => remove.mutate(job.id, { onSuccess: onClose, onError: fail }) : undefined}
      onClose={onClose}
      onSubmit={submit}
    >
      <Field label="Empresa" htmlFor="job-company">
        <Input id="job-company" maxLength={120} value={company} onChange={change(setCompany)} />
      </Field>
      <Field label="Cargo" htmlFor="job-role">
        <Input
          id="job-role"
          maxLength={120}
          placeholder="Ex.: Desenvolvimento Java júnior"
          value={role}
          onChange={change(setRole)}
        />
      </Field>
      <Field label="Link (opcional)" htmlFor="job-link">
        <Input
          id="job-link"
          type="url"
          maxLength={500}
          placeholder="https://…"
          value={link}
          onChange={change(setLink)}
        />
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Situação" htmlFor="job-status">
          <NativeSelect
            id="job-status"
            value={status}
            onChange={(e) => setStatus(e.target.value as JobStatus)}
          >
            {JOB_STATUSES.map((value) => (
              <option key={value} value={value}>
                {JOB_STATUS_LABELS[value]}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Field label="Candidatura em (opcional)" htmlFor="job-date">
          <Input
            id="job-date"
            type="date"
            min={DATE_MIN}
            value={appliedOn}
            onChange={change(setAppliedOn)}
          />
        </Field>
      </div>
      <Field label="Anotações (opcional)" htmlFor="job-notes">
        <Textarea id="job-notes" maxLength={4000} value={notes} onChange={change(setNotes)} />
      </Field>
    </FormDialog>
  );
}
