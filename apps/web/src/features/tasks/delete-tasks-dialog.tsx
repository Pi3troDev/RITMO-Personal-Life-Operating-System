import type { Task } from '@ritmo/shared';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { errorMessage } from '@/lib/http';
import { useDeleteTask } from './api';

/** Confirmation before deleting one or several tasks: there is no way back. */
export function DeleteTasksDialog({ tasks, onClose }: { tasks: Task[]; onClose: () => void }) {
  const remove = useDeleteTask();
  const [busy, setBusy] = useState(false);
  const many = tasks.length > 1;

  async function confirm() {
    setBusy(true);
    try {
      for (const task of tasks) await remove.mutateAsync(task.id);
      toast.success(many ? `${tasks.length} tarefas excluídas` : 'Tarefa excluída');
      onClose();
    } catch (error) {
      toast.error(errorMessage(error));
      setBusy(false);
    }
  }

  return (
    <Dialog open onOpenChange={(open) => (!open && !busy ? onClose() : undefined)}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{many ? `Excluir ${tasks.length} tarefas?` : 'Excluir tarefa?'}</DialogTitle>
          <DialogDescription className="break-words">
            {many ? 'Elas serão apagadas' : `“${tasks[0]?.title}” será apagada`} de vez. Não dá para desfazer.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            Cancelar
          </Button>
          <Button variant="destructive" onClick={() => void confirm()} disabled={busy}>
            {busy ? 'Excluindo…' : 'Excluir'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
