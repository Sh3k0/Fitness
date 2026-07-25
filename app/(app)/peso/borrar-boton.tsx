"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";

import { eliminarPesaje } from "./actions";

function Confirmar() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="min-h-12 flex-1 rounded-card border border-hairline text-foreground disabled:opacity-60"
    >
      {pending ? "Borrando…" : "Sí, borrar"}
    </button>
  );
}

/**
 * Borrado en dos pasos. Un solo toque no puede eliminar un dato: el botón vive
 * al final de un formulario que se usa con el pulgar y de pie, donde los toques
 * accidentales son la norma.
 */
export function BorrarPesaje({ id }: { id: string }) {
  const [confirmando, setConfirmando] = useState(false);

  if (!confirmando) {
    return (
      <button
        type="button"
        onClick={() => setConfirmando(true)}
        className="min-h-12 w-full rounded-card border border-hairline text-muted"
      >
        Borrar este pesaje
      </button>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted">
        Se borra este pesaje y no se puede deshacer.
      </p>
      <div className="flex gap-3">
        <button
          type="button"
          onClick={() => setConfirmando(false)}
          className="min-h-12 flex-1 rounded-card bg-surface text-muted"
        >
          Cancelar
        </button>
        <form action={eliminarPesaje} className="flex flex-1">
          <input type="hidden" name="id" value={id} />
          <Confirmar />
        </form>
      </div>
    </div>
  );
}
