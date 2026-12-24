import { useState } from 'react';
import type { z } from 'zod';
import { errorMessage } from '@/lib/http';

interface Mutation<V> {
  mutate: (
    variables: V,
    options: { onSuccess: () => void; onError: (error: unknown) => void },
  ) => void;
  isPending: boolean;
}

/** Valida com o schema, envia e guarda a mensagem de erro do formulário. */
export function useFormSubmit(onDone: () => void) {
  const [error, setError] = useState<string | null>(null);
  function send<V>(mutation: Mutation<V>, variables: V) {
    setError(null);
    mutation.mutate(variables, { onSuccess: onDone, onError: (e) => setError(errorMessage(e)) });
  }
  function submit<S extends z.ZodType, V>(
    schema: S,
    values: unknown,
    mutation: Mutation<V>,
    toVariables: (input: z.output<S>) => V,
  ) {
    const parsed = schema.safeParse(values);
    if (!parsed.success) setError(parsed.error.issues[0]?.message ?? 'Dados inválidos');
    else send(mutation, toVariables(parsed.data));
  }
  return { error, setError, send, submit };
}
