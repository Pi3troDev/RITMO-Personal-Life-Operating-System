import { createProjectInputSchema, type Project } from '@ritmo/shared';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useAreas } from '@/features/areas/api';
import { DEMO_MODE } from '@/lib/env';
import { errorMessage } from '@/lib/http';
import { LOGO_TYPES, MAX_LOGO_BYTES, useCreateProject, useSaveLogo, useUpdateProject } from './api';

const NO_AREA = '__none__';

type Field = 'name' | 'siteUrl' | 'repositoryUrl' | 'logo';

interface ProjectDialogProps {
  /** Quando informado, edita este projeto; sem ele, cria um novo. */
  project?: Project;
  onClose: () => void;
}

/** Formulário de criar e editar projeto. Monte só quando for abrir: o estado nasce dos dados atuais. */
export function ProjectDialog({ project, onClose }: ProjectDialogProps) {
  const [name, setName] = useState(project?.name ?? '');
  const [description, setDescription] = useState(project?.description ?? '');
  const [areaId, setAreaId] = useState(project?.areaId ?? NO_AREA);
  const [dueDate, setDueDate] = useState(project?.dueDate ?? '');
  const [siteUrl, setSiteUrl] = useState(project?.siteUrl ?? '');
  const [repositoryUrl, setRepositoryUrl] = useState(project?.repositoryUrl ?? '');
  const [logo, setLogo] = useState<File | null>(null);
  const [removeLogo, setRemoveLogo] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const { data: areas } = useAreas();
  const create = useCreateProject();
  const update = useUpdateProject();
  const saveLogo = useSaveLogo();
  const navigate = useNavigate();
  const saving = create.isPending || update.isPending || saveLogo.isPending;

  function chooseLogo(file: File | null) {
    const tooBig = !!file && file.size > MAX_LOGO_BYTES;
    setErrors((e) => ({ ...e, logo: tooBig ? 'O logo pode ter no máximo 1 MB.' : undefined }));
    setLogo(tooBig ? null : file);
    setRemoveLogo(false);
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const parsed = createProjectInputSchema.safeParse({
      name,
      description: description.trim() || null,
      areaId: areaId === NO_AREA ? null : areaId,
      dueDate: dueDate || null,
      siteUrl: siteUrl.trim() || null,
      repositoryUrl: repositoryUrl.trim() || null,
    });
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      setErrors({ [String(issue?.path[0] ?? 'name')]: issue?.message ?? 'Dados inválidos' });
      return;
    }

    let saved: Project;
    try {
      const result = project
        ? await update.mutateAsync({ id: project.id, ...parsed.data })
        : await create.mutateAsync(parsed.data);
      saved = result;
    } catch (e) {
      toast.error(errorMessage(e));
      return;
    }

    // O logo vai em um segundo pedido. Se falhar, o projeto já está salvo: avisamos só do logo.
    try {
      if (logo || removeLogo) await saveLogo.mutateAsync({ id: saved.id, file: logo });
      toast.success(project ? 'Projeto atualizado' : 'Projeto criado');
    } catch (e) {
      toast.error(`Projeto salvo, mas o logo não: ${errorMessage(e)}`);
    }
    onClose();
    if (!project) navigate(`/projetos/${saved.id}`);
  }

  function fieldError(field: Field) {
    return errors[field] ? (
      <p role="alert" className="text-xs text-destructive">
        {errors[field]}
      </p>
    ) : null;
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{project ? 'Editar projeto' : 'Novo projeto'}</DialogTitle>
          <DialogDescription>Um projeto reúne tarefas, links e o quanto já avançou.</DialogDescription>
        </DialogHeader>
        <form onSubmit={(e) => void submit(e)} noValidate className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="project-name">Nome</Label>
            <Input
              id="project-name"
              autoFocus
              value={name}
              maxLength={100}
              aria-invalid={!!errors.name}
              onChange={(e) => {
                setName(e.target.value);
                setErrors({});
              }}
            />
            {fieldError('name')}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="project-desc">Descrição (opcional)</Label>
            <Textarea
              id="project-desc"
              rows={2}
              value={description}
              maxLength={2000}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Área</Label>
              <Select value={areaId} onValueChange={setAreaId}>
                <SelectTrigger className="w-full" aria-label="Área">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NO_AREA}>Sem área</SelectItem>
                  {areas?.map((a) => (
                    <SelectItem key={a.id} value={a.id}>
                      {a.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="project-due">Prazo</Label>
              <Input id="project-due" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="project-site">Link do site (opcional)</Label>
            <Input
              id="project-site"
              type="url"
              placeholder="https://"
              value={siteUrl}
              maxLength={500}
              aria-invalid={!!errors.siteUrl}
              onChange={(e) => {
                setSiteUrl(e.target.value);
                setErrors({});
              }}
            />
            {fieldError('siteUrl')}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="project-repo">Link do repositório (opcional)</Label>
            <Input
              id="project-repo"
              type="url"
              placeholder="https://github.com/voce/projeto"
              value={repositoryUrl}
              maxLength={500}
              aria-invalid={!!errors.repositoryUrl}
              onChange={(e) => {
                setRepositoryUrl(e.target.value);
                setErrors({});
              }}
            />
            {fieldError('repositoryUrl')}
          </div>
          {DEMO_MODE ? null : (
            <div className="space-y-1.5">
              <Label htmlFor="project-logo">Logo (PNG, JPG ou WebP, até 1 MB)</Label>
              <Input
                id="project-logo"
                type="file"
                accept={LOGO_TYPES}
                onChange={(e) => chooseLogo(e.target.files?.[0] ?? null)}
              />
              {project?.logoUpdatedAt && !logo ? (
                <label className="flex items-center gap-2 text-xs text-muted-foreground">
                  <input type="checkbox" checked={removeLogo} onChange={(e) => setRemoveLogo(e.target.checked)} />
                  Remover o logo atual
                </label>
              ) : null}
              {fieldError('logo')}
            </div>
          )}
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Salvando…' : project ? 'Salvar' : 'Criar projeto'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
