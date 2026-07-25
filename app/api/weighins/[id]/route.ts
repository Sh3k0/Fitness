import { NextResponse } from "next/server";

import {
  errorDeValidacion,
  noAutorizado,
  noEncontrado,
  userIdDeSesion,
} from "@/lib/api";
import {
  actualizarPesaje,
  borrarPesaje,
  buscarPesaje,
} from "@/lib/weighins-db";
import { weighInPatchSchema } from "@/lib/validation";

// En Next 16 los params son asíncronos.
type Contexto = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Contexto) {
  const userId = await userIdDeSesion();
  if (!userId) return noAutorizado();

  const { id } = await params;
  const cuerpo = await request.json().catch(() => null);
  const parsed = weighInPatchSchema.safeParse(cuerpo);
  if (!parsed.success) return errorDeValidacion(parsed.error);

  if (!(await actualizarPesaje(userId, id, parsed.data))) return noEncontrado();

  return NextResponse.json(await buscarPesaje(userId, id));
}

export async function DELETE(_request: Request, { params }: Contexto) {
  const userId = await userIdDeSesion();
  if (!userId) return noAutorizado();

  const { id } = await params;
  if (!(await borrarPesaje(userId, id))) return noEncontrado();

  return new NextResponse(null, { status: 204 });
}
