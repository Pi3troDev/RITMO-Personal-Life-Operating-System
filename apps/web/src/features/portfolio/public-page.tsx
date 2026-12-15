import { publicPortfolioSchema } from '@ritmo/shared';
import { useQuery } from '@tanstack/react-query';
import { useParams } from 'react-router';
import { API_BASE } from '@/lib/http';

/** Só http/https vira link. */
const safe = (url: string | null) => (url && /^https?:\/\//i.test(url) ? url : null);

const AREAS: Record<string, string> = {
  backend: 'Backend',
  frontend: 'Frontend',
  aws: 'AWS',
  tools: 'Ferramentas',
};

function Out({ href, children }: { href: string | null; children: string }) {
  const url = safe(href);
  return url ? (
    <a className="text-primary underline" href={url} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  ) : null;
}

/** A página pública: sem login e sem enviar nenhum token. */
export function PublicPortfolioPage() {
  const { slug = '' } = useParams();
  const query = useQuery({
    queryKey: ['public-portfolio', slug],
    retry: false,
    queryFn: async () => {
      const response = await fetch(`${API_BASE}/public/portfolios/${encodeURIComponent(slug)}`);
      if (!response.ok) throw new Error(String(response.status));
      return publicPortfolioSchema.parse(await response.json());
    },
  });

  if (query.isPending) return <p className="p-8 text-center text-muted-foreground">Carregando…</p>;
  if (query.isError) {
    return (
      <main className="mx-auto max-w-xl p-8 text-center">
        <h1 className="text-2xl font-semibold">Portfólio não encontrado</h1>
        <p className="text-muted-foreground">O endereço está errado ou a página está desligada.</p>
      </main>
    );
  }

  const p = query.data;
  return (
    <main className="mx-auto max-w-3xl space-y-8 px-5 py-12">
      <header className="space-y-3">
        <h1 className="text-4xl font-bold">{p.displayName}</h1>
        {p.headline ? <p className="text-lg text-muted-foreground">{p.headline}</p> : null}
        <p className="flex gap-4">
          <Out href={p.githubUrl}>GitHub</Out>
          <Out href={p.linkedinUrl}>LinkedIn</Out>
        </p>
        {p.bio ? <p className="whitespace-pre-line">{p.bio}</p> : null}
      </header>
      {p.projects.length > 0 ? (
        <section aria-label="Projetos" className="space-y-3">
          <h2 className="text-xl font-semibold">Projetos</h2>
          <ul className="grid gap-4 sm:grid-cols-2">
            {p.projects.map((project) => (
              <li key={project.name} className="surface space-y-2 p-4">
                <h3 className="font-semibold">{project.name}</h3>
                {project.description ? (
                  <p className="text-sm text-muted-foreground">{project.description}</p>
                ) : null}
                <p className="flex gap-3 text-sm">
                  <Out href={project.siteUrl}>Ver no ar</Out>
                  <Out href={project.repositoryUrl}>Código</Out>
                </p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {p.skills.length > 0 ? (
        <section aria-label="Habilidades" className="space-y-3">
          <h2 className="text-xl font-semibold">O que eu sei</h2>
          {Object.entries(AREAS).map(([area, label]) => {
            const items = p.skills.filter((s) => s.area === area);
            return items.length === 0 ? null : (
              <p key={area} className="flex flex-wrap items-center gap-2">
                <span className="w-28 text-sm text-muted-foreground">{label}</span>
                {items.map((s) => (
                  <span key={s.name} className="rounded-full bg-muted px-3 py-1 text-sm">
                    {s.name}
                  </span>
                ))}
              </p>
            );
          })}
        </section>
      ) : null}
    </main>
  );
}
