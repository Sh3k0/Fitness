import { NextResponse } from "next/server";
import type { z } from "zod";

import { auth } from "@/auth";

/**
 * Id del usuario de la sesión, o `null` si no hay sesión.
 *
 * Es el único origen aceptable del `userId`. CLAUDE.md §8: nunca confíes en un
 * id que venga del cliente.
 */
export async function userIdDeSesion(): Promise<string | null> {
  const session = await auth();
  return session?.user?.id ?? null;
}

export const noAutorizado = () =>
  NextResponse.json({ error: "No autorizado." }, { status: 401 });

export const noEncontrado = () =>
  NextResponse.json({ error: "No encontrado." }, { status: 404 });

/** Convierte los errores de Zod en algo que la interfaz pueda enseñar tal cual. */
export function errorDeValidacion(error: z.ZodError) {
  return NextResponse.json(
    {
      error: error.issues[0]?.message ?? "Los datos no son válidos.",
      detalles: error.issues.map((i) => ({
        campo: i.path.join("."),
        mensaje: i.message,
      })),
    },
    { status: 400 },
  );
}
