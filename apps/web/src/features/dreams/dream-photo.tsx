import type { Dream } from '@ritmo/shared';
import { ImageOff, Sparkles } from 'lucide-react';
import { BlobImage } from '@/components/shared/blob-image';
import { cn } from '@/lib/utils';
import { useDreamImage } from './api';
import { photoFilter } from './summary';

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
        'flex items-center justify-center bg-muted text-muted-foreground',
        loading && 'animate-pulse',
      )}
      style={{ filter }}
    >
      {image.isError ? (
        <span className="flex flex-col items-center gap-1 text-xs">
          <ImageOff className="size-6" aria-hidden />
          Não foi possível carregar a foto
        </span>
      ) : (
        <Sparkles className="size-8" aria-hidden />
      )}
    </div>
  );
}
