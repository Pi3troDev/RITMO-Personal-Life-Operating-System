import { useCallback } from 'react';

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
