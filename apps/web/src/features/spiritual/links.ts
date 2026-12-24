/**
 * Leitura do texto num site externo. O RITMO não traz nem baixa nenhuma tradução: o endereço só é
 * aberto quando a pessoa clica, e leva apenas o livro e o capítulo.
 */
export const READER_NAME = 'BibleGateway';

export function readerUrl(bookName: string, chapter: number) {
  const search = encodeURIComponent(`${bookName} ${chapter}`);
  return `https://www.biblegateway.com/passage/?search=${search}&version=ARC`;
}
