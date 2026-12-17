import {
  bookQuoteSchema,
  bookSchema,
  readingLogSchema,
  readingSummarySchema,
  type Book,
  type BookInput,
  type BookQuoteInput,
} from '@ritmo/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { api } from '@/lib/http';

export function useBooks() {
  return useQuery({
    queryKey: ['reading', 'books'],
    queryFn: () => api.get('/books', { schema: z.array(bookSchema) }),
    staleTime: 0,
  });
}

export function useReadingSummary() {
  return useQuery({
    queryKey: ['reading', 'summary'],
    queryFn: () => api.get('/books/summary', { schema: readingSummarySchema }),
    staleTime: 0,
  });
}

/** Os bytes da capa. A rota exige login, então uma tag `<img src>` não serviria. */
export function useBookCover(book: Pick<Book, 'id' | 'hasCover' | 'coverVersion'>) {
  return useQuery({
    queryKey: ['book-cover', book.id, book.coverVersion],
    queryFn: () => api.blob(`/books/${book.id}/cover`, { cache: 'no-store' }),
    enabled: book.hasCover,
    staleTime: Infinity,
  });
}

export function useBookLogs(bookId: string) {
  return useQuery({
    queryKey: ['reading', 'logs', bookId],
    queryFn: () => api.get(`/books/${bookId}/logs`, { schema: z.array(readingLogSchema) }),
    staleTime: 0,
  });
}

export function useBookQuotes(bookId: string) {
  return useQuery({
    queryKey: ['reading', 'quotes', bookId],
    queryFn: () => api.get(`/books/${bookId}/quotes`, { schema: z.array(bookQuoteSchema) }),
  });
}

/** Os campos que o PUT substitui, a partir de um livro já salvo. */
export function toBookInput(book: Book): BookInput {
  return {
    title: book.title,
    author: book.author,
    category: book.category,
    totalPages: book.totalPages,
    status: book.status,
    link: book.link,
    notes: book.notes,
    rating: book.rating,
    finishedOn: book.finishedOn,
  };
}

function useInvalidateReading() {
  const queryClient = useQueryClient();
  return () => void queryClient.invalidateQueries({ queryKey: ['reading'] });
}

export interface SaveBook {
  id?: string;
  input: BookInput;
  /** Arquivo: troca a capa. `null`: remove. Omitido: mantém. */
  cover?: File | null;
}

export function useSaveBook() {
  const invalidate = useInvalidateReading();
  return useMutation({
    mutationFn: async ({ id, input, cover }: SaveBook) => {
      const saved = id
        ? await api.put(`/books/${id}`, input, { schema: bookSchema })
        : await api.post('/books', input, { schema: bookSchema });
      // A capa vai em um segundo pedido. Se ele falhar, o livro já existe: devolve o erro à parte,
      // para a tela avisar sem criar o mesmo livro duas vezes.
      let coverError: unknown = null;
      try {
        if (cover) {
          const form = new FormData();
          form.append('file', cover);
          await api.put(`/books/${saved.id}/cover`, form, { schema: bookSchema });
        } else if (cover === null && saved.hasCover) {
          await api.delete(`/books/${saved.id}/cover`);
        }
      } catch (error) {
        coverError = error;
      }
      return { book: saved, coverError };
    },
    onSettled: invalidate,
  });
}

export function useDeleteBook() {
  const queryClient = useQueryClient();
  const invalidate = useInvalidateReading();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/books/${id}`),
    onSuccess: (_data, id) => {
      queryClient.removeQueries({ queryKey: ['book-cover', id] });
      queryClient.removeQueries({ queryKey: ['reading', 'logs', id] });
      queryClient.removeQueries({ queryKey: ['reading', 'quotes', id] });
    },
    onSettled: invalidate,
  });
}

export function useSetPage() {
  const invalidate = useInvalidateReading();
  return useMutation({
    mutationFn: ({ id, page }: { id: string; page: number }) =>
      api.put(`/books/${id}/progress`, { page }, { schema: bookSchema }),
    onSettled: invalidate,
  });
}

export function useDeleteLog(bookId: string) {
  const invalidate = useInvalidateReading();
  return useMutation({
    mutationFn: (logId: string) => api.delete(`/books/${bookId}/logs/${logId}`),
    onSettled: invalidate,
  });
}

export function useAddQuote(bookId: string) {
  const invalidate = useInvalidateReading();
  return useMutation({
    mutationFn: (input: BookQuoteInput) =>
      api.post(`/books/${bookId}/quotes`, input, { schema: bookQuoteSchema }),
    onSettled: invalidate,
  });
}

export function useDeleteQuote(bookId: string) {
  const invalidate = useInvalidateReading();
  return useMutation({
    mutationFn: (quoteId: string) => api.delete(`/books/${bookId}/quotes/${quoteId}`),
    onSettled: invalidate,
  });
}
