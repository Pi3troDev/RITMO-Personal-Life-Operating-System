import {
  ACCOUNT_KIND_LABELS,
  accountInputSchema,
  accountValueInputSchema,
  centsToInput,
  parseMoneyToCents,
  type Account,
  type AccountKind,
} from '@ritmo/shared';
import { useState } from 'react';
import { useDeleteFinance, useInformValue, useSaveAccount } from './api';
import { DeleteButton, FormDialog, SelectField, TextField } from './parts';
import { useFormSubmit } from './use-form-submit';

export function AccountDialog({
  account,
  initialKind = 'checking',
  onClose,
}: {
  account?: Account;
  initialKind?: AccountKind;
  onClose: () => void;
}) {
  const [name, setName] = useState(account?.name ?? '');
  const [kind, setKind] = useState<AccountKind>(account?.kind ?? initialKind);
  const [initial, setInitial] = useState(account ? centsToInput(account.initialBalanceCents) : '');
  const [archived, setArchived] = useState(account?.archived ?? false);
  const save = useSaveAccount();
  const remove = useDeleteFinance();
  const form = useFormSubmit(onClose);

  function submit() {
    const cents = initial.trim() === '' ? 0 : parseMoneyToCents(initial);
    if (cents === null) return form.setError('Informe um saldo válido');
    form.submit(
      accountInputSchema,
      { name, kind, initialBalanceCents: cents, archived },
      save,
      (input) => ({ id: account?.id, input }),
    );
  }

  return (
    <FormDialog
      title={account ? 'Editar conta' : 'Nova conta'}
      description="Reservas e investimentos não entram no disponível para gastar."
      pending={save.isPending}
      error={form.error}
      onSubmit={submit}
      onClose={onClose}
      secondary={
        account ? (
          <DeleteButton onConfirm={() => form.send(remove, `accounts/${account.id}`)} />
        ) : null
      }
    >
      <TextField label="Nome" autoFocus maxLength={60} value={name} onChange={setName} />
      <div className="grid gap-3 sm:grid-cols-2">
        <SelectField
          label="Tipo"
          value={kind}
          onChange={(v) => setKind(v as AccountKind)}
          options={Object.entries(ACCOUNT_KIND_LABELS).map(([value, label]) => ({ value, label }))}
        />
        <TextField
          label="Saldo inicial"
          inputMode="decimal"
          placeholder="0,00"
          value={initial}
          onChange={setInitial}
        />
      </div>
      {account ? (
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            className="size-4 accent-primary"
            checked={archived}
            onChange={(e) => setArchived(e.target.checked)}
          />
          Arquivada (sai das opções de lançamento)
        </label>
      ) : null}
    </FormDialog>
  );
}

export function ValueDialog({ account, onClose }: { account: Account; onClose: () => void }) {
  const [value, setValue] = useState(centsToInput(account.currentValueCents));
  const inform = useInformValue();
  const form = useFormSubmit(onClose);

  function submit() {
    const cents = parseMoneyToCents(value);
    if (cents === null) return form.setError('Informe um valor válido');
    form.submit(accountValueInputSchema, { currentValueCents: cents }, inform, (input) => ({
      id: account.id,
      ...input,
    }));
  }

  return (
    <FormDialog
      title={`Valor atual de ${account.name}`}
      description="Copie o valor que o banco ou a corretora mostra hoje."
      pending={inform.isPending}
      error={form.error}
      onSubmit={submit}
      onClose={onClose}
    >
      <TextField
        label="Valor atual (R$)"
        autoFocus
        inputMode="decimal"
        value={value}
        onChange={setValue}
      />
    </FormDialog>
  );
}
