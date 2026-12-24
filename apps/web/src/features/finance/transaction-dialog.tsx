import {
  centsToInput,
  parseMoneyToCents,
  TRANSACTION_TYPE_LABELS,
  transactionInputSchema,
  type Transaction,
  type TransactionType,
} from '@ritmo/shared';
import { useState } from 'react';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { todayKey } from '@/lib/dates';
import { useAccounts, useDeleteFinance, useFinanceCategories, useSaveTransaction } from './api';
import { DeleteButton, FormDialog, SelectField, TextField } from './parts';
import { useFormSubmit } from './use-form-submit';

/** Valores iniciais de um lançamento novo (por exemplo, o aporte aberto pelos Investimentos). */
export interface TransactionPreset {
  type?: TransactionType;
  description?: string;
  accountId?: string;
  toAccountId?: string;
}

export function TransactionDialog({
  transaction,
  preset,
  onClose,
}: {
  transaction?: Transaction;
  preset?: TransactionPreset;
  onClose: () => void;
}) {
  const start = transaction ?? preset;
  const [type, setType] = useState<TransactionType>(start?.type ?? 'expense');
  const [description, setDescription] = useState(start?.description ?? '');
  const [amount, setAmount] = useState(transaction ? centsToInput(transaction.amountCents) : '');
  const [date, setDate] = useState(transaction?.date ?? todayKey());
  const [categoryId, setCategoryId] = useState(transaction?.categoryId ?? '');
  const [accountId, setAccountId] = useState(start?.accountId ?? '');
  const [toAccountId, setToAccountId] = useState(start?.toAccountId ?? '');
  const [note, setNote] = useState(transaction?.note ?? '');
  const accounts = useAccounts().data ?? [];
  const categories = useFinanceCategories().data ?? [];
  const save = useSaveTransaction();
  const remove = useDeleteFinance();
  const form = useFormSubmit(onClose);

  // Arquivada só aparece se o lançamento já a usa.
  const usable = accounts.filter(
    (a) => !a.archived || a.id === transaction?.accountId || a.id === transaction?.toAccountId,
  );
  const account = accountId || usable.find((a) => !a.isReserved)?.id || usable[0]?.id || '';
  const options = usable.map((a) => ({ value: a.id, label: a.name }));
  const isTransfer = type === 'transfer';

  function submit() {
    const amountCents = parseMoneyToCents(amount);
    if (amountCents === null) return form.setError('Informe um valor válido, como 25,90');
    if (date > todayKey()) return form.setError('A data não pode ser no futuro');
    form.submit(
      transactionInputSchema,
      {
        type,
        description,
        amountCents,
        date,
        accountId: account,
        toAccountId: isTransfer ? toAccountId || null : null,
        categoryId: isTransfer ? null : categoryId || null,
        note: note.trim() || null,
      },
      save,
      (input) => ({ id: transaction?.id, input }),
    );
  }

  return (
    <FormDialog
      title={transaction ? 'Editar lançamento' : 'Novo lançamento'}
      description={
        isTransfer ? 'Mover dinheiro entre suas contas não é entrada nem saída.' : undefined
      }
      pending={save.isPending}
      error={form.error}
      onSubmit={submit}
      onClose={onClose}
      secondary={
        transaction ? (
          <DeleteButton onConfirm={() => form.send(remove, `transactions/${transaction.id}`)} />
        ) : null
      }
    >
      <Tabs
        value={type}
        onValueChange={(v) => {
          setType(v as TransactionType);
          setCategoryId('');
          form.setError(null);
        }}
      >
        <TabsList className="w-full" aria-label="Tipo de lançamento">
          {(['expense', 'income', 'transfer'] as const).map((t) => (
            <TabsTrigger key={t} value={t} className="flex-1">
              {TRANSACTION_TYPE_LABELS[t]}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
      <TextField
        label="Descrição"
        autoFocus
        maxLength={120}
        value={description}
        onChange={setDescription}
      />
      <div className="grid grid-cols-2 gap-3">
        <TextField
          label="Valor (R$)"
          inputMode="decimal"
          placeholder="0,00"
          value={amount}
          onChange={setAmount}
        />
        <TextField label="Data" type="date" max={todayKey()} value={date} onChange={setDate} />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <SelectField
          label={isTransfer ? 'Origem' : 'Conta'}
          value={account}
          onChange={setAccountId}
          options={options}
        />
        {isTransfer ? (
          <SelectField
            label="Destino"
            value={toAccountId}
            onChange={setToAccountId}
            options={options.filter((o) => o.value !== account)}
          />
        ) : (
          <SelectField
            label="Categoria"
            value={categoryId}
            onChange={setCategoryId}
            none="Sem categoria"
            options={categories
              .filter((c) => c.kind === type)
              .map((c) => ({ value: c.id, label: c.name }))}
          />
        )}
      </div>
      <TextField label="Observação (opcional)" maxLength={500} value={note} onChange={setNote} />
    </FormDialog>
  );
}
