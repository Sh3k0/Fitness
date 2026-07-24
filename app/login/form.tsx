"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";

import { login, type LoginState } from "./actions";

const INITIAL: LoginState = { error: null };

// El borde no es decorativo: sobre el fondo gris claro, un campo sin él resulta
// casi invisible y no se ve dónde hay que escribir.
const FIELD =
  "min-h-12 rounded-card border border-hairline bg-surface px-4";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="min-h-12 w-full rounded-card bg-foreground text-background font-medium disabled:opacity-60"
    >
      {pending ? "Entrando…" : "Entrar"}
    </button>
  );
}

export function LoginForm({ desde }: { desde?: string }) {
  const [state, formAction] = useActionState(login, INITIAL);

  return (
    <form action={formAction} className="mt-8 flex flex-col gap-4">
      {desde ? <input type="hidden" name="desde" value={desde} /> : null}

      <label className="flex flex-col gap-2">
        <span className="text-sm text-muted">Email</span>
        <input
          name="email"
          type="email"
          autoComplete="username"
          inputMode="email"
          required
          className={FIELD}
        />
      </label>

      <label className="flex flex-col gap-2">
        <span className="text-sm text-muted">Contraseña</span>
        <input
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className={FIELD}
        />
      </label>

      {state.error ? (
        // Dice qué ha pasado, sin pedir perdón (ROADMAP Fase 8).
        <p role="alert" className="text-sm text-info">
          {state.error}
        </p>
      ) : null}

      <SubmitButton />
    </form>
  );
}
