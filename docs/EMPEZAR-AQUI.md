# Cómo arrancar el proyecto

## Qué hay en esta carpeta

| Fichero | Para qué sirve |
|---|---|
| `CLAUDE.md` | Contexto permanente. Claude Code lo lee solo, en cada sesión. Stack, diseño, modelo de datos y reglas de negocio. |
| `ROADMAP.md` | Las 9 fases del proyecto. Se va marcando lo hecho. |
| `routine-seed.json` | Una rutina de ejemplo (6 días, 45 ejercicios) ya parseada y con los rangos de reps arreglados. Fixture de los tests del importador y datos de prueba — **no** es la rutina que entrenas ahora. |

## Pasos

1. Crea una carpeta vacía para el proyecto y copia dentro estos tres ficheros.
   `CLAUDE.md` tiene que quedar en la raíz: es donde Claude Code lo busca.

2. Copia también tu Excel (`Copia_de_Entreno_salud.xlsx`) en la carpeta, para poder
   probar el importador de verdad en la Fase 3.

3. Abre Claude Code en esa carpeta y di:

   > Lee CLAUDE.md y ROADMAP.md. Arranca la Fase 0.

4. Al terminar cada fase, marca las casillas en `ROADMAP.md` y pide la siguiente.
   Trabajar fase a fase es lo que evita que se desmadre: cada una acaba en algo
   desplegado y usable.

## Antes de la Fase 0, ten a mano

- Cuenta en **Neon** (gratis, sin tarjeta) → te dará la `DATABASE_URL`.
- Cuenta en **Vercel** (gratis), conectada a tu GitHub.
- `NEXTAUTH_SECRET`: genérala con `openssl rand -base64 32`.
- Las VAPID keys no hacen falta hasta la Fase 7: `npx web-push generate-vapid-keys`.

> Los pasos concretos de Neon y Vercel, con las trampas de la cadena de
> conexión, están en **[DESPLIEGUE.md](DESPLIEGUE.md)**.

## Dos avisos que te ahorrarán tiempo

**El Excel corrompe tus rangos de repeticiones.** Sheets convierte `6-8` en la fecha
`2026-08-06`. Está documentado y resuelto en `CLAUDE.md` §5, y el importador lo
tolera — así que puedes seguir editando tu Excel como siempre. Pero no te extrañes
si lo abres y ves fechas.

**Los push en iPhone solo funcionan con la PWA instalada** en la pantalla de inicio.
En una pestaña normal de Safari no llegan. Por eso la Fase 2 (instalable) va antes
que la Fase 7 (notificaciones).
