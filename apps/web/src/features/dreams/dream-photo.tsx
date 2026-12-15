import type { Dream } from '@ritmo/shared';
import { ImageOff, Sparkles } from 'lucide-react';
import { useCallback } from 'react';
import { cn } from '@/lib/utils';
import { useDreamImage } from './api';
import { photoFilter } from './summary';

/**
 * Mostra um arquivo em memória. A URL `blob:` é criada quando a `<img>` entra na tela e liberada
 * quando ela sai (ou quando o arquivo muda).
 */
export function BlobImage({
  blob,
  alt,
  className,
  style,
}: {
  blob: Blob;
  alt: string;
  className?: string;
  style?: React.CSSProperties;
}) {
  const attach = useCallback(
    (img: HTMLImageElement | null) => {
      if (!img) return;
      const url = URL.createObjectURL(blob);
      img.src = url;
      return () => URL.revokeObjectURL(url);
    },
    [blob],
  );
  return <img ref={attach} alt={alt} className={className} style={style} />;
}

const BACKDROPS = [
  ['var(--violet)', 'var(--sky)'],
  ['var(--coral)', 'var(--amber)'],
  ['var(--primary)', 'var(--sky)'],
  ['var(--area-ingles)', 'var(--violet)'],
] as const;

/** Sem foto, um degradê próprio de cada sonho, para o mural não ficar com buracos. */
function backdrop(id: string) {
  const sum = [...id].reduce((total, char) => total + char.charCodeAt(0), 0);
  const [from, to] = BACKDROPS[sum % BACKDROPS.length]!;
  return `linear-gradient(140deg, ${from}, ${to})`;
}

/** A foto de um sonho, cobrindo o espaço que o pai reservar (o pai precisa ser `relative`). */
export function DreamPhoto({
  dream,
  className,
  fit = 'cover',
}: {
  dream: Dream;
  className?: string;
  /** `contain` mostra a foto inteira (modo inspiração). */
  fit?: 'cover' | 'contain';
}) {
  const image = useDreamImage(dream);
  const filter = photoFilter(dream.progress);
  const box = cn('absolute inset-0 size-full transition-[filter,scale] duration-700', className);

  if (dream.hasImage && image.data) {
    return (
      <BlobImage
        blob={image.data}
        alt={`Foto do sonho ${dream.title}`}
        className={cn(box, fit === 'cover' ? 'object-cover' : 'object-contain')}
        style={{ filter }}
      />
    );
  }
  const loading = dream.hasImage && image.isPending;
  return (
    <div
      aria-hidden={!image.isError}
      className={cn(
        box,
        'flex items-center justify-center text-white/80',
        loading && 'animate-pulse',
      )}
      style={{ background: backdrop(dream.id), filter }}
    >
      {image.isError ? (
        <span className="flex flex-col items-center gap-1 text-xs">
          <ImageOff className="size-6" aria-hidden />
          Não foi possível carregar a foto
        </span>
      ) : (
        <Sparkles className="size-10" />
      )}
    </div>
  );
}
