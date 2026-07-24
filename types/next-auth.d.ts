import type { DefaultSession } from "next-auth";

// Añade `id` a la sesión. Sin esto, `session.user.id` no existe en el tipo y
// las rutas de API no podrían filtrar por usuario de forma type-safe.
declare module "next-auth" {
  interface Session {
    user: {
      id: string;
    } & DefaultSession["user"];
  }
}
