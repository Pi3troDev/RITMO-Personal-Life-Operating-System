import { createShortcutInputSchema, type Shortcut, type PaletteColor } from '@ritmo/shared';
import { Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { LOGO_TYPES, MAX_LOGO_BYTES, toDataUrl } from '@/features/projects/api';
import { errorMessage } from '@/lib/http';
import { useCreateShortcut, useDeleteShortcut, useSaveShortcutLogo, useShortcutLogo, useUpdateShortcut } from './api';
import { ColorPicker } from '@/components/shared/color-picker';
import { hostOf, paletteTone } from '@/components/shared/palette';
import { ShortcutFace, TILE } from './shortcut-face';
import { normalizeUrl } from './url';

/** Cria um atalho, ou edita o que veio em `shortcut`. É montado só enquanto está aberto. */
export function ShortcutDialog({ shortcut, onClose }: { shortcut: Shortcut | null; onClose: () => void }) {
  const create = useCreateShortcut();
  const update = useUpdateShortcut();
  const saveLogo = useSaveShortcutLogo();
  const remove = useDeleteShortcut();
  const current = useShortcutLogo(shortcut?.id ?? '', shortcut?.logoUpdatedAt ?? null);

  const [title, setTitle] = useState(shortcut?.title ?? '');
  const [url, setUrl] = useState(shortcut?.url ?? '');
  const [color, setColor] = useState<PaletteColor>(shortcut?.color ?? 'jade');
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [removeLogo, setRemoveLogo] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const busy = create.isPending || update.isPending || saveLogo.isPending || remove.isPending;
  const logo = preview ?? (removeLogo ? null : (current.data ?? null));

  async function chooseLogo(chosen: File | null) {
    if (chosen && chosen.size > MAX_LOGO_BYTES) {
      setError('O logo pode ter no máximo 1 MB.');
      return;
    }
    setError(null);
    setFile(chosen);
    setRemoveLogo(false);
    setPreview(chosen ? await toDataUrl(chosen) : null);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    const parsed = createShortcutInputSchema.safeParse({ title, url: normalizeUrl(url), color });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Confira os campos.');
      return;
    }
    let saved: Shortcut;
    try {
      saved = shortcut
        ? await update.mutateAsync({ id: shortcut.id, ...parsed.data })
        : await create.mutateAsync(parsed.data);
    } catch (e) {
      setError(errorMessage(e));
      return;
    }
    // A logo vai em um segundo pedido. Se falhar, o atalho já está salvo: avisamos só dela.
    try {
      if (file || (removeLogo && shortcut?.logoUpdatedAt)) await saveLogo.mutateAsync({ id: saved.id, file });
    } catch (e) {
      toast.error(`Atalho salvo, mas a logo não: ${errorMessage(e)}`);
    }
    onClose();
  }

  function destroy() {
    if (!shortcut) return;
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    remove.mutate(shortcut.id, { onSuccess: onClose, onError: (e) => setError(errorMessage(e)) });
  }

  return (
    <Dialog open onOpenChange={(open) => (!open && !busy ? onClose() : undefined)}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{shortcut ? 'Editar atalho' : 'Novo atalho'}</DialogTitle>
          <DialogDescription>Um endereço que você abre sempre: e-mail, curso, banco, repositório…</DialogDescription>
        </DialogHeader>
        <form onSubmit={(e) => void submit(e)} className="space-y-4" noValidate>
          <div className="mx-auto w-36" aria-hidden style={paletteTone(color)}>
            <div className={TILE}>
              <ShortcutFace title={title} host={hostOf(normalizeUrl(url))} logo={logo} />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="shortcut-title">Nome</Label>
            <Input id="shortcut-title" value={title} maxLength={40} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="shortcut-url">Endereço</Label>
            <Input
              id="shortcut-url"
              value={url}
              inputMode="url"
              placeholder="exemplo.com"
              onChange={(e) => setUrl(e.target.value)}
            />
          </div>

          <div>
            <p className="mb-2 text-sm font-medium">Cor</p>
            <ColorPicker value={color} onChange={setColor} />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="shortcut-logo">Logo (PNG, JPG ou WebP, até 1 MB)</Label>
            <Input
              id="shortcut-logo"
              type="file"
              accept={LOGO_TYPES}
              onChange={(e) => void chooseLogo(e.target.files?.[0] ?? null)}
            />
            {logo ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setFile(null);
                  setPreview(null);
                  setRemoveLogo(true);
                }}
              >
                Remover logo
              </Button>
            ) : null}
          </div>

          {error ? (
            <p role="alert" className="text-xs text-destructive">
              {error}
            </p>
          ) : null}

          <DialogFooter className="sm:justify-between">
            {shortcut ? (
              <Button type="button" variant={confirmDelete ? 'destructive' : 'ghost'} onClick={destroy} disabled={busy}>
                <Trash2 aria-hidden />
                {confirmDelete ? 'Confirmar exclusão' : 'Excluir'}
              </Button>
            ) : (
              <span />
            )}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={onClose} disabled={busy}>
                Cancelar
              </Button>
              <Button type="submit" disabled={busy}>
                {busy ? 'Salvando…' : 'Salvar'}
              </Button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
