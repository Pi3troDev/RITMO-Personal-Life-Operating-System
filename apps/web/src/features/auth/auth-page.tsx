import { zodResolver } from '@hookform/resolvers/zod';
import {
  loginInputSchema,
  registerInputSchema,
  type LoginInput,
  type RegisterInput,
} from '@ritmo/shared';
import { ArrowRight, Eye, EyeOff, Lock, Mail, User, type LucideIcon } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useLocation, useNavigate } from 'react-router';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RitmoSymbol, RitmoWordmark } from '@/components/brand/ritmo-logo';
import { DEMO_MODE } from '@/lib/env';
import { errorMessage } from '@/lib/http';
import { useLogin, useRegister } from './api';

function AuthLayout({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footer: React.ReactNode;
}) {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-background px-5 py-10">
      <main className="w-full max-w-sm">
        <div className="mb-8 flex items-center justify-center gap-3 text-foreground">
          <RitmoSymbol className="h-9 w-auto shrink-0" />
          <RitmoWordmark className="h-4 w-auto shrink-0" />
        </div>
        <div className="surface p-6 sm:p-7">
          <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
          <div className="mt-6">{children}</div>
          <p className="mt-5 text-center text-sm text-muted-foreground">{footer}</p>
        </div>
        {DEMO_MODE ? (
          <p className="mt-4 text-center text-xs text-muted-foreground">
            Modo demonstração: qualquer e-mail válido e senha com 8+ caracteres entram com dados de
            exemplo.
          </p>
        ) : null}
      </main>
    </div>
  );
}

function Field({
  label,
  icon: Icon,
  error,
  children,
}: {
  label: string;
  icon: LucideIcon;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      <div className="relative [&_input]:h-11 [&_input]:pl-10">
        <Icon
          className="pointer-events-none absolute left-3.5 top-1/2 z-10 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
        {children}
      </div>
      {error ? (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}

/** Campo de senha com botão de mostrar/ocultar. */
function PasswordInput(props: React.ComponentProps<typeof Input>) {
  const [visible, setVisible] = useState(false);
  return (
    <>
      <Input {...props} type={visible ? 'text' : 'password'} className="pr-11" />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? 'Ocultar senha' : 'Mostrar senha'}
        className="absolute right-1.5 top-1/2 z-10 flex size-9 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground"
      >
        {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </>
  );
}

function SubmitButton({ pending, idle, busy }: { pending: boolean; idle: string; busy: string }) {
  return (
    <Button type="submit" className="h-11 w-full" disabled={pending}>
      {pending ? (
        <>
          <span
            className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent"
            aria-hidden
          />
          {busy}
        </>
      ) : (
        <>
          {idle} <ArrowRight aria-hidden />
        </>
      )}
    </Button>
  );
}

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const login = useLogin();
  const { register, handleSubmit, formState } = useForm<LoginInput>({
    resolver: zodResolver(loginInputSchema),
    defaultValues: { email: '', password: '' },
  });
  const from = (location.state as { from?: string } | null)?.from ?? '/meu-dia';

  return (
    <AuthLayout
      title="Bem-vindo de volta"
      subtitle="Entre para continuar de onde parou."
      footer={
        <>
          Ainda não tem conta?{' '}
          <Link to="/cadastro" className="font-medium text-foreground underline underline-offset-4">
            Criar conta
          </Link>
        </>
      }
    >
      <form
        noValidate
        className="space-y-4"
        onSubmit={handleSubmit((values) =>
          login.mutate(values, { onSuccess: () => navigate(from, { replace: true }) }),
        )}
      >
        <Field label="E-mail" icon={Mail} error={formState.errors.email?.message}>
          <Input
            type="email"
            autoComplete="email"
            autoFocus
            {...register('email')}
            aria-invalid={!!formState.errors.email}
          />
        </Field>
        <Field label="Senha" icon={Lock} error={formState.errors.password?.message}>
          <PasswordInput
            autoComplete="current-password"
            {...register('password')}
            aria-invalid={!!formState.errors.password}
          />
        </Field>
        {login.isError ? (
          <p role="alert" className="text-sm text-destructive">
            {errorMessage(login.error)}
          </p>
        ) : null}
        <SubmitButton pending={login.isPending} idle="Entrar" busy="Entrando…" />
      </form>
    </AuthLayout>
  );
}

export function RegisterPage() {
  const navigate = useNavigate();
  const signUp = useRegister();
  const { register, handleSubmit, formState } = useForm<RegisterInput>({
    resolver: zodResolver(registerInputSchema),
    defaultValues: { name: '', email: '', password: '' },
  });

  return (
    <AuthLayout
      title="Crie sua conta"
      subtitle="Um só lugar para tempo, hábitos, objetivos e dinheiro."
      footer={
        <>
          Já tem conta?{' '}
          <Link to="/entrar" className="font-medium text-foreground underline underline-offset-4">
            Entrar
          </Link>
        </>
      }
    >
      <form
        noValidate
        className="space-y-4"
        onSubmit={handleSubmit((values) =>
          signUp.mutate(values, { onSuccess: () => navigate('/meu-dia', { replace: true }) }),
        )}
      >
        <Field label="Nome" icon={User} error={formState.errors.name?.message}>
          <Input
            autoComplete="name"
            autoFocus
            {...register('name')}
            aria-invalid={!!formState.errors.name}
          />
        </Field>
        <Field label="E-mail" icon={Mail} error={formState.errors.email?.message}>
          <Input
            type="email"
            autoComplete="email"
            {...register('email')}
            aria-invalid={!!formState.errors.email}
          />
        </Field>
        <Field label="Senha" icon={Lock} error={formState.errors.password?.message}>
          <PasswordInput
            autoComplete="new-password"
            {...register('password')}
            aria-invalid={!!formState.errors.password}
          />
        </Field>
        {signUp.isError ? (
          <p role="alert" className="text-sm text-destructive">
            {errorMessage(signUp.error)}
          </p>
        ) : null}
        <SubmitButton pending={signUp.isPending} idle="Criar conta" busy="Criando conta…" />
      </form>
    </AuthLayout>
  );
}
