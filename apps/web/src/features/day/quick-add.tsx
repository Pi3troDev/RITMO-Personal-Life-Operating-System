import { Plus } from 'lucide-react';
import { useState, type FormEvent, type Ref } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { errorMessage } from '@/lib/http';
import { useAddTaskForDay } from './api';

/** Uma linha para anotar uma tarefa de hoje sem sair da tela. */
export function QuickAdd({ date, inputRef }: { date: string; inputRef: Ref<HTMLInputElement> }) {
  const add = useAddTaskForDay(date);
  const [title, setTitle] = useState('');

  function submit(event: FormEvent) {
    event.preventDefault();
    const text = title.trim();
    if (!text || add.isPending) return;
    add.mutate(text, {
      onSuccess: () => setTitle(''),
      onError: (e) => toast.error(errorMessage(e)),
    });
  }

  return (
    <form onSubmit={submit} className="flex gap-2 px-1 pb-3">
      <Input
        ref={inputRef}
        value={title}
        maxLength={200}
        onChange={(e) => setTitle(e.target.value)}
        aria-label="Nova tarefa para hoje"
        placeholder="Anotar uma tarefa para hoje…"
      />
      <Button type="submit" size="icon" disabled={!title.trim() || add.isPending} aria-label="Adicionar tarefa">
        <Plus aria-hidden />
      </Button>
    </form>
  );
}
