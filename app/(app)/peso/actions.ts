"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { userIdDeSesion } from "@/lib/api";
import { weighInSchema } from "@/lib/validation";
import {
  actualizarPesaje,
  borrarPesaje,
  crearPesaje,
} from "@/lib/weighins-db";

export type FormState = { error: string | null };

/** Pasa el FormData por el mismo schema que usa la API. */
function leerFormulario(formData: FormData) {
  return weighInSchema.safeParse(Object.fromEntries(formData));
}

export async function guardarPesaje(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const userId = await userIdDeSesion();
  if (!userId) redirect("/login");

  const parsed = leerFormulario(formData);
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const id = formData.get("id");

  if (typeof id === "string" && id !== "") {
    const ok = await actualizarPesaje(userId, id, parsed.data);
    if (!ok) return { error: "Ese pesaje ya no existe." };
  } else {
    await crearPesaje(userId, parsed.data);
  }

  revalidatePath("/peso");
  revalidatePath("/peso/evolucion");
  // Fuera del try de arriba: redirect funciona lanzando una excepción.
  redirect("/peso");
}

export async function eliminarPesaje(formData: FormData): Promise<void> {
  const userId = await userIdDeSesion();
  if (!userId) redirect("/login");

  const id = formData.get("id");
  if (typeof id === "string" && id !== "") {
    await borrarPesaje(userId, id);
  }

  revalidatePath("/peso");
  revalidatePath("/peso/evolucion");
  redirect("/peso");
}
