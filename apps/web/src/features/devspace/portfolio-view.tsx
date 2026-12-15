import { portfolioSettingsSchema, type PortfolioSettings } from '@ritmo/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useProjects } from '@/features/projects/api';
import { api, errorMessage } from '@/lib/http';

const EMPTY: PortfolioSettings = {
  slug: '',
  enabled: false,
  displayName: '',
  headline: '',
  bio: '',
  githubUrl: '',
  linkedinUrl: '',
  showSkills: false,
  projectIds: [],
};

const KEY = ['dev', 'portfolio'];

export function PortfolioView() {
  const settings = useQuery({
    queryKey: KEY,
    queryFn: async () =>
      (await api.get('/dev/portfolio', { schema: portfolioSettingsSchema })) ?? null,
  });
  if (settings.isPending) return <p className="text-muted-foreground">Carregando…</p>;
  if (settings.isError) return <p role="alert">{errorMessage(settings.error)}</p>;
  return <PortfolioForm saved={settings.data} />;
}

function PortfolioForm({ saved }: { saved: PortfolioSettings | null }) {
  const [form, setForm] = useState<PortfolioSettings>(saved ?? EMPTY);
  const projects = useProjects();
  const queryClient = useQueryClient();
  const save = useMutation({
    mutationFn: (input: PortfolioSettings) =>
      api.put('/dev/portfolio', input, { schema: portfolioSettingsSchema }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: KEY });
      toast.success('Portfólio salvo.');
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  const set = <K extends keyof PortfolioSettings>(key: K, value: PortfolioSettings[K]) =>
    setForm((f) => ({ ...f, [key]: value }));
  const toggle = (id: string, on: boolean) =>
    set('projectIds', on ? [...form.projectIds, id] : form.projectIds.filter((p) => p !== id));
  const submit = (event: FormEvent) => {
    event.preventDefault();
    save.mutate(form);
  };

  const field = (
    key: 'slug' | 'displayName' | 'headline' | 'githubUrl' | 'linkedinUrl',
    label: string,
    props: React.ComponentProps<typeof Input> = {},
  ) => (
    <div className="space-y-1.5">
      <Label htmlFor={`pf-${key}`}>{label}</Label>
      <Input id={`pf-${key}`} value={form[key]} onChange={(e) => set(key, e.target.value)} {...props} />
    </div>
  );

  return (
    <form onSubmit={submit} className="surface max-w-2xl space-y-4 p-5">
      <p className="text-sm text-muted-foreground">
        Começa desligado. Ligado, <strong>qualquer pessoa com o endereço</strong> vê o que você marcar
        aqui, sem precisar de conta. Seu e-mail nunca aparece.
      </p>
      {field('slug', 'Endereço (letras minúsculas, números e hífen)', {
        required: true,
        maxLength: 40,
        pattern: '[a-z0-9][a-z0-9\\-]{1,38}[a-z0-9]',
      })}
      {field('displayName', 'Nome que aparece', { required: true, maxLength: 80 })}
      {field('headline', 'Frase de apresentação', { maxLength: 120 })}
      <div className="space-y-1.5">
        <Label htmlFor="pf-bio">Sobre você</Label>
        <Textarea id="pf-bio" maxLength={1000} value={form.bio} onChange={(e) => set('bio', e.target.value)} />
      </div>
      {field('githubUrl', 'GitHub (link)', { type: 'url', maxLength: 500 })}
      {field('linkedinUrl', 'LinkedIn (link)', { type: 'url', maxLength: 500 })}
      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Projetos que aparecem (até 12)</legend>
        <p className="text-xs text-muted-foreground">
          Aparecem nome, descrição e links, inclusive o do repositório.
        </p>
        {(projects.data ?? []).map((p) => (
          <label key={p.id} className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={form.projectIds.includes(p.id)}
              onChange={(e) => toggle(p.id, e.target.checked)}
            />
            {p.name}
          </label>
        ))}
      </fieldset>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={form.showSkills} onChange={(e) => set('showSkills', e.target.checked)} />
        Mostrar as habilidades marcadas como &quot;Já sei&quot;
      </label>
      <label className="flex items-center gap-2 text-sm font-medium">
        <input type="checkbox" checked={form.enabled} onChange={(e) => set('enabled', e.target.checked)} />
        Portfólio ligado (público)
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={save.isPending}>
          Salvar
        </Button>
        {saved?.enabled ? (
          <a className="text-sm text-primary underline" href={`/p/${saved.slug}`} target="_blank" rel="noopener">
            Ver minha página: /p/{saved.slug}
          </a>
        ) : null}
      </div>
    </form>
  );
}
