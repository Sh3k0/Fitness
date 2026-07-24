"use server";

import { AuthError } from "next-auth";
import { redirect } from "next/navigation";

import { signIn } from "@/auth";
import { credentialsSchema } from "@/lib/validation";

export type LoginState = { error: string | null };

export async function login(
  _prev: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const parsed = credentialsSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const destino = formData.get("desde");
  // Solo rutas internas: un "desde" con URL absoluta sería un open redirect.
  const redirectTo =
    typeof destino === "string" && /^\/(?!\/)/.test(destino) ? destino : "/peso";

  try {
    // redirect:false es lo que permite mostrar el error en la propia pantalla.
    // Con el valor por defecto, Auth.js redirige por su cuenta y el mensaje
    // nunca llega al formulario.
    await signIn("credentials", { ...parsed.data, redirect: false });
  } catch (error) {
    if (error instanceof AuthError) {
      return { error: "Email o contraseña incorrectos." };
    }
    throw error;
  }

  // Fuera del try: redirect() funciona lanzando una excepción, y el catch de
  // arriba la confundiría con un fallo de autenticación.
  redirect(redirectTo);
}
