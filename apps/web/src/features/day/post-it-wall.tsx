import { createPostItInputSchema, type PaletteColor, type PostIt } from '@ritmo/shared';
import { Pencil, Pin, PinOff, Plus, StickyNote, Trash2 } from 'lucide-react';
import { useState, type FormEvent, type KeyboardEvent } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { errorMessage } from '@/lib/http';
import { cn } from '@/lib/utils';
import { useCreatePostIt, useDeletePostIt, usePostIts, useUpdatePostIt } from './api';
import { ColorPicker } from '@/components/shared/color-picker';
import { paletteTone } from '@/components/shared/palette';

const PAPER =
  'relative flex min-h-40 flex-col rounded-xl rounded-br-3xl border border-[color-mix(in_oklab,var(--tone)_40%,transparent)] bg-[color-mix(in_oklab,var(--tone)_22%,var(--card))] p-3 shadow-[0_12px_24px_-18px_var(--tone)]';

const ICON_BUTTON =
  'flex size-7 items-center justify-center rounded-full text-foreground/70 transition-colors hover:bg-foreground/10 hover:text-foreground max-sm:size-9';

/** O papel em modo de escrita: serve para colar um novo e para editar. */
function Editor({
  initial,
  busy,
  onSave,
  onCancel,
}: {
  initial: { content: string; color: PaletteColor };
  busy: boolean;
  onSave: (value: { content: string; color: PaletteColor }) => void;
  onCancel: () => void;
}) {
  const [content, setContent] = useState(initial.content);
  const [color, setColor] = useState(initial.color);

  function submit(event?: FormEvent) {
    event?.preventDefault();
    const parsed = createPostItInputSchema.safeParse({ content, color });
    if (parsed.success && !busy) onSave(parsed.data);
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.key === 'Escape') onCancel();
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) submit();
  }

  return (
    <form onSubmit={submit} className={cn(PAPER, 'gap-2')} style={paletteTone(color)}>
      <textarea
        autoFocus
        value={content}
        maxLength={500}
        rows={4}
        onChange={(e) => setContent(e.target.value)}
        onKeyDown={onKeyDown}
        aria-label="Texto do post-it"
        placeholder="Escreva aqui…"
        className="w-full flex-1 resize-none bg-transparent text-sm leading-relaxed outline-none placeholder:text-muted-foreground"
      />
      <ColorPicker small value={color} onChange={setColor} />
      <div className="flex justify-end gap-1.5">
        <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="submit" size="sm" disabled={!content.trim() || busy}>
          Salvar
        </Button>
      </div>
    </form>
  );
}

function Note({ note, tilt }: { note: PostIt; tilt: string }) {
  const update = useUpdatePostIt();
  const remove = useDeletePostIt();
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const fail = (e: unknown) => toast.error(errorMessage(e));

  if (editing) {
    return (
      <li>
        <Editor
          initial={note}
          busy={update.isPending}
          onCancel={() => setEditing(false)}
          onSave={(value) =>
            update.mutate(
              { id: note.id, pinned: note.pinned, ...value },
              { onSuccess: () => setEditing(false), onError: fail },
            )
          }
        />
      </li>
    );
  }

  return (
    <li
      style={paletteTone(note.color)}
      className={cn('group transition-transform duration-200 hover:rotate-0', tilt)}
      onMouseLeave={() => setConfirming(false)}
    >
      <article className={cn(PAPER, 'h-full')}>
        {note.pinned ? <Pin className="absolute -top-2 left-3 size-4 fill-[var(--tone)] text-[var(--tone)]" aria-label="Fixado" /> : null}
        <p className="flex-1 whitespace-pre-wrap break-words text-sm leading-relaxed">{note.content}</p>
        <div className="mt-2 flex items-center justify-end gap-0.5 transition-opacity focus-within:opacity-100 sm:opacity-0 sm:group-hover:opacity-100">
          {confirming ? (
            <Button variant="destructive" size="sm" onClick={() => remove.mutate(note.id, { onError: fail })}>
              Confirmar exclusão
            </Button>
          ) : (
            <>
              <button
                type="button"
                className={ICON_BUTTON}
                aria-label={note.pinned ? 'Desafixar post-it' : 'Fixar post-it'}
                onClick={() =>
                  update.mutate(
                    { id: note.id, content: note.content, color: note.color, pinned: !note.pinned },
                    { onError: fail },
                  )
                }
              >
                {note.pinned ? <PinOff className="size-3.5" aria-hidden /> : <Pin className="size-3.5" aria-hidden />}
              </button>
              <button type="button" className={ICON_BUTTON} aria-label="Editar post-it" onClick={() => setEditing(true)}>
                <Pencil className="size-3.5" aria-hidden />
              </button>
              <button type="button" className={ICON_BUTTON} aria-label="Excluir post-it" onClick={() => setConfirming(true)}>
                <Trash2 className="size-3.5" aria-hidden />
              </button>
            </>
          )}
        </div>
      </article>
    </li>
  );
}

const TILTS = ['-rotate-1', 'rotate-1', '-rotate-[0.5deg]', 'rotate-[0.5deg]'];

export function PostItWall() {
  const { data: notes } = usePostIts();
  const create = useCreatePostIt();
  const [adding, setAdding] = useState(false);

  return (
    <section aria-labelledby="notes-title" className="surface p-4">
      <h2 id="notes-title" className="mb-4 flex items-center gap-2 text-sm font-semibold">
        <StickyNote className="size-4 text-[var(--amber)]" aria-hidden />
        Post-its
      </h2>
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(12rem,1fr))] gap-3">
        {(notes ?? []).map((note, index) => (
          <Note key={note.id} note={note} tilt={TILTS[index % TILTS.length]!} />
        ))}
        <li>
          {adding ? (
            <Editor
              initial={{ content: '', color: 'amber' }}
              busy={create.isPending}
              onCancel={() => setAdding(false)}
              onSave={(value) =>
                create.mutate(value, {
                  onSuccess: () => setAdding(false),
                  onError: (e) => toast.error(errorMessage(e)),
                })
              }
            />
          ) : (
            <button
              type="button"
              onClick={() => setAdding(true)}
              className="flex min-h-40 w-full flex-col items-center justify-center gap-2 rounded-xl rounded-br-3xl border border-dashed border-border text-sm text-muted-foreground transition-colors hover:border-[var(--amber)] hover:text-foreground"
            >
              <Plus className="size-5" aria-hidden />
              Novo post-it
            </button>
          )}
        </li>
      </ul>
    </section>
  );
}
