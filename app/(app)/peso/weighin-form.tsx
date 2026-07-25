"use client";

import Link from "next/link";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";

import { guardarPesaje, type FormState } from "./actions";
import { CAMPOS_OPCIONALES, CAMPO_PESO, type Campo } from "./campos";

const INITIAL: FormState = { error: null };

const FIELD = "min-h-12 rounded-card border border-hairline bg-surface px-4";

/** Valores iniciales al editar. Las claves son los nombres de los campos. */
export type ValoresPesaje = {
  id?: string;
  date: string;
  note?: string | null;
} & Record<string, string | number | null | undefined>;

function CampoNumero({
  campo,
  defaultValue,
  autoFocus,
}: {
  campo: Campo;
  defaultValue?: string | number | null;
  autoFocus?: boolean;
}) {
  return (
    <label className="flex items-center justify-between gap-4">
      <span className="text-muted">
        {campo.etiqueta}
        {campo.unidad ? (
          <span className="text-sm"> ({campo.unidad})</span>
        ) : null}
      </span>
      <input
        name={campo.nombre}
        type="text"
        // decimal saca el teclado con coma; numeric, el de enteros. Un type
        // "number" daría flechas y rechazaría la coma en algunos navegadores.
        inputMode={campo.entero ? "numeric" : "decimal"}
        autoComplete="off"
        autoFocus={autoFocus}
        defaultValue={defaultValue ?? ""}
        className={`${FIELD} w-32 text-right`}
      />
    </label>
  );
}

function BotonGuardar() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="min-h-14 w-full rounded-card bg-foreground text-background font-medium disabled:opacity-60"
    >
      {pending ? "Guardando…" : "Guardar pesaje"}
    </button>
  );
}

export function WeighInForm({ valores }: { valores?: ValoresPesaje }) {
  const [state, formAction] = useActionState(guardarPesaje, INITIAL);
  const editando = Boolean(valores?.id);

  return (
    <form action={formAction} className="mt-6 flex flex-col gap-6">
      {editando ? <input type="hidden" name="id" value={valores!.id} /> : null}

      <label className="flex items-center justify-between gap-4">
        <span className="text-muted">Fecha</span>
        <input
          name="date"
          type="date"
          required
          defaultValue={valores?.date ?? new Date().toISOString().slice(0, 10)}
          className={`${FIELD} w-44`}
        />
      </label>

      {/* El peso, destacado: es el único obligatorio y el que se anota siempre. */}
      <div className="rounded-card bg-surface p-4">
        <CampoNumero
          campo={CAMPO_PESO}
          defaultValue={valores?.[CAMPO_PESO.nombre] as number | undefined}
          autoFocus={!editando}
        />
      </div>

      <div className="flex flex-col gap-4">
        <h2 className="text-sm text-muted">Resto de datos de la báscula</h2>
        {CAMPOS_OPCIONALES.map((campo) => (
          <CampoNumero
            key={campo.nombre}
            campo={campo}
            defaultValue={valores?.[campo.nombre] as number | undefined}
          />
        ))}
      </div>

      <label className="flex flex-col gap-2">
        <span className="text-muted">Nota</span>
        <textarea
          name="note"
          rows={2}
          defaultValue={valores?.note ?? ""}
          placeholder="En ayunas, después de entrenar…"
          className="rounded-card border border-hairline bg-surface p-4"
        />
      </label>

      {state.error ? (
        <p role="alert" className="text-sm text-info">
          {state.error}
        </p>
      ) : null}

      {/* Acción principal abajo: se usa con una mano (CLAUDE.md §3). */}
      <div className="flex flex-col gap-3">
        <BotonGuardar />
        <Link
          href="/peso"
          className="flex min-h-12 items-center justify-center text-muted"
        >
          Cancelar
        </Link>
      </div>
    </form>
  );
}
