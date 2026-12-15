import type { AgendaItem } from '@ritmo/shared';
import { CalendarClock, CalendarX, ExternalLink, MapPin } from 'lucide-react';
import { Link } from 'react-router';
import { paletteTone } from '@/components/shared/palette';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useNow } from '@/lib/use-now';
import { classWhen, countdownText, safeUrl } from '../logic';

/** O local da aula: link clicável só quando for http/https; qualquer outro texto fica como texto. */
export function ClassPlace({ location }: { location: string | null }) {
  if (!location) return null;
  const url = safeUrl(location);
  if (url) {
    return (
      <Button asChild size="sm" variant="outline">
        <a href={url} target="_blank" rel="noopener noreferrer">
          <ExternalLink aria-hidden /> Entrar na aula
          <span className="sr-only"> (abre em outra aba)</span>
        </a>
      </Button>
    );
  }
  return (
    <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
      <MapPin className="size-4 shrink-0" aria-hidden />
      <span className="min-w-0 break-words">{location}</span>
    </p>
  );
}

/** O cartão "Próxima aula" do painel, com a contagem regressiva. */
export function NextClassCard({
  next,
  loading,
  failed,
  connected,
}: {
  next: AgendaItem | undefined;
  loading: boolean;
  failed: boolean;
  connected: boolean;
}) {
  const now = useNow(30_000);

  if (loading) return <Skeleton className="h-32 w-full rounded-2xl" aria-label="Carregando a próxima aula" />;

  if (!next) {
    return (
      <section aria-labelledby="next-class-title" className="surface flex items-start gap-3 p-4 sm:p-5">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground">
          <CalendarX className="size-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h2 id="next-class-title" className="text-sm font-semibold">
            Próxima aula
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {failed
              ? 'Não foi possível ler a sua agenda agora. Tente de novo em instantes.'
              : connected
              ? 'Nenhuma aula nos próximos 30 dias. Marque a próxima no Google Calendar com “inglês” no nome.'
              : 'Conecte o Google Calendar na Agenda para ver aqui as suas aulas de inglês.'}
          </p>
          <Button asChild variant="outline" size="sm" className="mt-3">
            <Link to={connected ? '/ingles?aba=aulas' : '/agenda'}>
              {connected ? 'Ver como funciona' : 'Ir para a Agenda'}
            </Link>
          </Button>
        </div>
      </section>
    );
  }

  const start = new Date(next.start);
  const happening = start <= now;

  return (
    <section
      aria-labelledby="next-class-title"
      className="tinted flex flex-wrap items-center gap-x-5 gap-y-3 p-4 sm:p-5"
      style={paletteTone('amber')}
    >
      <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[color-mix(in_oklab,var(--tone)_24%,transparent)] text-[var(--tone)]">
        <CalendarClock className="size-5" aria-hidden />
      </span>
      <div className="min-w-[12rem] flex-1">
        <h2 id="next-class-title" className="eyebrow">
          Próxima aula
        </h2>
        <p className="break-words text-lg font-semibold">{next.title}</p>
        <p className="text-sm text-muted-foreground">{classWhen(next)}</p>
        <p className="mt-1 text-sm font-medium text-[var(--tone)]">
          {happening ? 'Acontecendo agora' : countdownText(start, now)}
        </p>
      </div>
      <ClassPlace location={next.location} />
    </section>
  );
}
