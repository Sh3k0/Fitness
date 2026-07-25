import { NextResponse } from "next/server";

import { errorDeValidacion, noAutorizado, userIdDeSesion } from "@/lib/api";
import { crearPesaje, listarPesajes } from "@/lib/weighins-db";
import { weighInSchema } from "@/lib/validation";

export async function GET() {
  const userId = await userIdDeSesion();
  if (!userId) return noAutorizado();

  return NextResponse.json(await listarPesajes(userId));
}

export async function POST(request: Request) {
  const userId = await userIdDeSesion();
  if (!userId) return noAutorizado();

  const cuerpo = await request.json().catch(() => null);
  const parsed = weighInSchema.safeParse(cuerpo);
  if (!parsed.success) return errorDeValidacion(parsed.error);

  // El userId sale de la sesión, nunca del cuerpo de la petición.
  const pesaje = await crearPesaje(userId, parsed.data);
  return NextResponse.json(pesaje, { status: 201 });
}
