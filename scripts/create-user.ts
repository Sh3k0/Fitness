/**
 * Alta del único usuario de la app.
 *
 * No hay registro público en la interfaz a propósito (ROADMAP Fase 0): esta app
 * tiene un solo usuario y una pantalla de registro sería una puerta abierta sin
 * ninguna ventaja.
 *
 *   npm run create-user -- mi@email.com 'mi contraseña'
 *
 * Si el email ya existe, actualiza la contraseña en vez de fallar, que es lo
 * que uno quiere cuando la ha olvidado.
 */
import "dotenv/config";
import bcrypt from "bcryptjs";

import { prisma } from "../lib/prisma";
import { credentialsSchema } from "../lib/validation";

async function main() {
  const [email, password] = process.argv.slice(2);

  if (!email || !password) {
    console.error("Uso: npm run create-user -- <email> <contraseña>");
    process.exit(1);
  }

  const parsed = credentialsSchema.safeParse({ email, password });
  if (!parsed.success) {
    console.error(parsed.error.issues.map((i) => i.message).join("\n"));
    process.exit(1);
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 10);

  const user = await prisma.user.upsert({
    where: { email: parsed.data.email },
    update: { passwordHash },
    create: { email: parsed.data.email, passwordHash },
  });

  console.log(`Usuario listo: ${user.email} (${user.id})`);
}

main()
  .catch((error) => {
    console.error("No se pudo dar de alta al usuario.");
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
