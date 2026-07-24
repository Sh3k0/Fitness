import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    // En Prisma 7 la URL vive aquí, no en schema.prisma.
    url: process.env["DATABASE_URL"],
  },
});
