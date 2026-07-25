# Fit Tracker

PWA personal de seguimiento fitness: peso corporal y entrenamiento en un solo
sitio, sustituyendo a dos apps Android. Un solo usuario, coste cero.

- **`CLAUDE.md`** — contexto permanente: stack, diseño, modelo de datos y reglas
  de negocio. Léelo antes de tocar nada.
- **`ROADMAP.md`** — las 9 fases del proyecto y su estado.
- **`routine-seed.json`** — una rutina de ejemplo ya parseada (6 días, 45
  ejercicios). Fixture de los tests del importador, no la rutina activa.

## Estado

Fases 0 (cimientos) y 1 (módulo báscula) construidas y verificadas en local.
Falta conectar la base de datos y desplegar en Vercel:
**[docs/DESPLIEGUE.md](docs/DESPLIEGUE.md)**.

## Puesta en marcha

```bash
npm install
cp .env.example .env.local     # y rellena DATABASE_URL y AUTH_SECRET
npx prisma db push             # crea las tablas
npm run create-user -- tu@email.com 'tu contraseña'
npm run dev
```

La base de datos es Postgres en [Neon](https://neon.com) (gratis, sin tarjeta).
En local usa su cadena **directa**; la que lleva `-pooler` es para Vercel. El
porqué, en [docs/DESPLIEGUE.md](docs/DESPLIEGUE.md).

Nada del código está atado a Neon: cambiar de proveedor es cambiar
`DATABASE_URL`.

No hay registro público: el único usuario se da de alta con `create-user`.

## Comandos

| Comando | Para qué |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Build de producción (incluye TypeScript) |
| `npm run lint` | ESLint |
| `npm test` | Tests unitarios (Vitest) |
| `npm run create-user -- <email> <contraseña>` | Alta o cambio de contraseña del usuario |
| `npx prisma db push` | Sincroniza el esquema con la base de datos |
| `npx prisma generate` | Regenera el cliente tras tocar el esquema |

## Notas del stack

Tres cosas que sorprenden si vienes de versiones anteriores:

- **`proxy.ts`, no `middleware.ts`.** Next 16 renombró el fichero. Su runtime es
  Node, no edge, que es justo lo que necesita Prisma.
- **Prisma 7 exige un driver adapter.** `new PrismaClient()` sin adaptador no
  conecta con nada; ver `lib/prisma.ts`.
- **Tailwind 4 no tiene `tailwind.config.ts`.** Los tokens de diseño viven en
  `@theme`, dentro de `app/globals.css`.
