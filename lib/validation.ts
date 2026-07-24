import { z } from "zod";

/** Credenciales de acceso. Única puerta de entrada: no hay registro público. */
export const credentialsSchema = z.object({
  email: z.email({ message: "Escribe un email válido." }),
  password: z
    .string()
    .min(8, { message: "La contraseña tiene al menos 8 caracteres." }),
});

export type Credentials = z.infer<typeof credentialsSchema>;
