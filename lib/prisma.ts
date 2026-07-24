import { PrismaPg } from "@prisma/adapter-pg";

// Ruta relativa, no el alias "@/": scripts/create-user.ts se ejecuta fuera de
// Next, y ahí los alias de tsconfig no se resuelven.
import { PrismaClient } from "../app/generated/prisma/client";

// En desarrollo Next recarga los módulos en cada cambio. Sin este singleton,
// cada recarga abriría un pool nuevo y Supabase agotaría las conexiones.
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function createClient() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error(
      "Falta DATABASE_URL. Cópiala de Supabase a .env.local (ver docs/EMPEZAR-AQUI.md).",
    );
  }

  // Prisma 7 exige un driver adapter: `new PrismaClient()` a secas ya no
  // conecta con nada.
  return new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
}

export const prisma = globalForPrisma.prisma ?? createClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
