# ROADMAP — Fit Tracker

Plan en 9 fases. Cada fase es un incremento desplegable y termina con algo que se
puede usar de verdad. Lee `CLAUDE.md` antes de empezar cualquiera.

**Cómo usar este documento:** dile a Claude Code *"arranca la Fase 1"*. Al terminar,
marca las casillas y pasa a la siguiente. No adelantes fases: cada una asume que la
anterior está cerrada y desplegada.

---

## Fase 0 — Cimientos

Objetivo: repo vacío desplegado en Vercel con login funcionando.

- [x] `create-next-app` con TypeScript, Tailwind y App Router.
- [x] Tokens de diseño de `CLAUDE.md` §3 en `globals.css`
      (colores, Inter, números tabulares, dark mode, foco visible, reduced-motion).
      Nota: con Tailwind 4 la configuración es CSS-first, no hay `tailwind.config.ts`.
- [ ] Base de datos Postgres (Neon), `DATABASE_URL` en `.env.local`.
      ← **te toca a ti**, ver `docs/DESPLIEGUE.md`
- [x] Prisma con el esquema completo de `CLAUDE.md` §4. `prisma db push`.
      Verificado contra un Postgres 16 local: 9 tablas y el array de enum
      `MuscleGroup[]` creados correctamente.
- [x] Auth.js v5 con Credentials + bcrypt. Página `/login`.
- [x] Script `scripts/create-user.ts` para dar de alta al único usuario (no hay
      registro público en la interfaz).
- [x] Middleware que protege todo salvo `/login`.
      En Next 16 el fichero se llama `proxy.ts`; la sesión se revalida además en
      el layout, porque la comprobación del proxy es optimista.
- [x] Layout base: navegación inferior de dos pestañas (Peso · Entreno), estilo iOS.
- [ ] Desplegado en Vercel con las variables de entorno puestas. ← **te toca a ti**

**Hecho cuando:** puedo entrar con mi email y contraseña desde el móvil y ver dos
pestañas vacías.

> Estado: todo lo verificable sin cuentas externas está hecho y probado en local
> (login correcto e incorrecto, protección de rutas, sesión persistente tras
> recargar, claro y oscuro). Quedan las dos casillas que dependen de tus cuentas
> de Neon y Vercel.

---

## Fase 1 — Módulo báscula

Objetivo: el MVP real. Sustituye a la primera app Android.

- [x] Formulario de pesaje. Solo `weightKg` es obligatorio; el resto opcionales:
      grasa %, masa muscular, masa ósea, agua %, grasa visceral, metabolismo basal,
      IMC, proteína %, edad metabólica.
      Teclado numérico decimal en móvil (`inputMode="decimal"`).
      Fecha por defecto hoy, editable.
      Los 11 campos van visibles, sin plegar, para copiarlos de arriba abajo
      mirando la báscula. Se acepta la coma decimal.
- [x] `POST`/`GET /api/weighins` con validación Zod y filtro por `userId`.
      También `PATCH`/`DELETE` en `/api/weighins/[id]`.
- [x] Listado del histórico, agrupado por mes, con la variación respecto al pesaje
      anterior.
- [x] Editar y borrar un pesaje. El borrado pide confirmación.
- [x] Pantalla de evolución: gráfica por métrica (Recharts), selector de rango
      (30 días / 3 meses / 1 año / todo).
- [x] **Medias semanales** — el usuario ya las tenía en su app anterior y las
      quiere. Media móvil de 7 días superpuesta a la línea de peso: es lo que
      quita el ruido del día a día.
      Ventana de calendario, no de número de mediciones, porque el usuario se
      pesa 2–3 veces por semana. Se interrumpe donde solo hay un pesaje en la
      ventana, en vez de dibujar una tendencia inventada.
- [x] Estado vacío que invite a registrar el primer pesaje, no un hueco en blanco.

**Hecho cuando:** puedo dejar de usar la app antigua de peso.

> Estado: construido y verificado en local (27 tests unitarios, 13 de API y 11
> de navegador). Falta que la app esté desplegada para usarla de verdad desde el
> móvil, que depende de las casillas pendientes de la Fase 0.

---

## Fase 2 — PWA instalable

Objetivo: que se comporte como una app nativa en ambos móviles.

- [ ] `manifest.json` (standalone, `start_url` al dashboard, tema `#F5F5F7`).
- [ ] Iconos 192 y 512, más versión maskable.
- [ ] `sw.js` registrado: por ahora solo instalación, el push llega en la Fase 7.
- [ ] Metadatos de iOS: `apple-mobile-web-app-capable`, `apple-touch-icon`,
      `viewport-fit=cover` y respeto de las safe areas (la barra inferior no puede
      quedar bajo el indicador de inicio del iPhone).
- [ ] Aviso de instalación: en Android el `beforeinstallprompt`; en iOS,
      instrucciones para "Compartir → Añadir a pantalla de inicio", porque Safari
      no ofrece el prompt.

**Hecho cuando:** el icono está en la pantalla de inicio del Android y del iPhone,
y al abrirlo no se ve barra de navegador.

---

## Fase 3 — Importar la rutina

Objetivo: meter el Excel del usuario en la base de datos.

- [ ] Parser de Excel con SheetJS. Lee bloques separados por filas vacías; cada
      bloque con cabecera `Ejercicio | Sets | Reps | Int` es un día.
- [ ] **Manejo de los rangos-fecha** — ver `CLAUDE.md` §5. Es el punto crítico de
      esta fase. Una celda de tipo fecha significa `repMin = día`, `repMax = mes`.
- [ ] Soportar los tres formatos de reps: fecha corrupta, texto `12-15`, y `Máx`
      (→ `isAmrap: true`).
- [ ] Ignorar la hoja `Copia de Hoja 1` y las columnas `Semana 1..5`.
- [ ] **Deduplicación en tres niveles** contra el catálogo `Exercise`, según
      `CLAUDE.md` §6.6. Nivel 1 automático; niveles 2 y 3 se proponen y los confirma
      el usuario. Nunca fusionar solo por parecido.
- [ ] Guardar los alias aceptados, para no repetir la pregunta en la siguiente
      importación. Poder deshacer una fusión.
- [ ] **Alta de grupo muscular** para cada ejercicio nuevo (`CLAUDE.md` §6.7):
      músculo principal obligatorio, secundarios opcionales, con sugerencia
      pre-escrita a partir del nombre y confirmación del usuario.
- [ ] Tests del parser usando `routine-seed.json` como resultado esperado:
      6 días, 45 ejercicios, rangos correctos.
- [ ] Tests de la deduplicación con los casos reales de `CLAUDE.md` §6.6:
      `Hip Thrust`/`Hip thrust` se unen · `Machine Incline Press`/`Incline Machine
      Press` se proponen · `Hack Squat`/`Sissy Hack Squat` **no** se unen ·
      las tres variantes de `Lateral Raise` **no** se unen.
- [ ] Pantalla de importación: subir fichero → **previsualización de lo que se va a
      crear**, con las fusiones propuestas y los grupos musculares a confirmar →
      confirmar. Nunca importar a ciegas.
- [ ] Vista de la rutina: los 6 días, sus ejercicios, series, rango y etiqueta de
      técnica de intensidad.
- [ ] Edición manual de un ejercicio, incluido su grupo muscular, por si el parser
      o la sugerencia se equivocan.

**Hecho cuando:** subo mi Excel, veo mis 6 días con `6-8` donde el Excel decía
`2026-08-06`, la app me propone unir los dos "Incline Machine Press" y **no** me
propone unir Hack Squat con Sissy Hack Squat.

---

## Fase 4 — Registrar el entreno

Objetivo: sustituir a la segunda app Android. La pantalla más importante del
proyecto: se usa de pie, con una mano, entre series.

- [ ] Pantalla de inicio de entreno: propone el siguiente día de la rotación
      (`CLAUDE.md` §6.1), con opción de elegir otro.
- [ ] Crear `WorkoutSession` al empezar.
- [ ] Vista de ejercicio: nombre, series objetivo, rango de reps, etiqueta de
      técnica de intensidad.
- [ ] Por cada serie, dos campos: peso y reps.
      **El peso viene precargado** con el de la última vez (valor real, editable).
      Las reps de la última vez se muestran como **texto fantasma** al lado, en gris
      claro. Nunca precargues el input de reps.
- [ ] Guardar cada serie según se completa, no al final: si se cierra la app a
      media sesión no se pierde nada.
- [ ] Campo de notas por ejercicio, con la nota anterior colapsada.
- [ ] **Sustituir ejercicio** a mitad de sesión (`CLAUDE.md` §6.9): elegir otro del
      catálogo o crear uno nuevo. El `SetLog` apunta al ejercicio realmente hecho y
      `routineExerciseId` al hueco planificado — el esquema ya lo soporta, no hace
      falta campo nuevo. El volumen cuenta para el sustituto.
- [ ] Poder añadir o quitar series sobre la marcha.
- [ ] Resumen al terminar y marcar la sesión como completada.
- [ ] Historial por ejercicio: qué peso movía cada semana, incluidos ciclos
      anteriores (`CLAUDE.md` §6.5).

**Hecho cuando:** entreno una sesión entera con el móvil sin abrir la app antigua.

---

## Fase 5 — Progresión automática

Objetivo: que la app me diga cuándo subir de peso.

- [ ] `lib/progression.ts`, función pura, con tests unitarios propios.
      Regla completa en `CLAUDE.md` §6.3.
- [ ] Casos que los tests deben cubrir:
      todas las series al tope → subir · una serie corta → mantener ·
      sin historial → campo vacío · `isAmrap` → nunca sugiere subida ·
      menos series de las objetivo → mantener.
- [ ] Cuando toca subir: el input se precarga con el peso propuesto
      (último + `defaultIncrementKg`) y aparece el aviso naranja "Toca subir de peso".
- [ ] Aprender del usuario: si edita el incremento propuesto, guardar el valor real
      como nuevo `defaultIncrementKg` de ese ejercicio.
- [ ] Indicador visual del progreso del ejercicio respecto a la última vez.
- [ ] **Detección de estancamiento** (`CLAUDE.md` §6.4): N sesiones seguidas sin
      llegar al tope del rango y sin subir peso. Umbral configurable, por defecto 3.
- [ ] Al marcar un ejercicio como estancado, mostrar el histórico de esas sesiones
      y **las notas que se escribieron en ellas** — suele estar ahí la explicación.
      Informar, no dar órdenes: la decisión es del usuario.
- [ ] El aviso de estancamiento va en gris o azul. El naranja sigue reservado para
      "toca subir de peso".
- [ ] Tests: `isAmrap` nunca se marca estancado · una subida de peso reinicia el
      contador · un tope alcanzado reinicia el contador.

**Hecho cuando:** hago 12/12/12 en un rango 8-12 y la próxima semana la app me
propone más peso sola; y si llevo un mes clavado en Pec Deck, me lo dice.

---

## Fase 6 — Volumen por grupo muscular

Objetivo: saber cuánto estímulo recibe cada músculo por semana. Regla de conteo en
`CLAUDE.md` §6.7.

- [ ] `lib/volume.ts`, función pura y testeada: series semanales por grupo muscular
      a partir de los `SetLog` reales. Principal 1 serie, secundario 0,5.
- [ ] Pantalla de volumen: barras por grupo muscular de la semana en curso, con la
      semana anterior como referencia.
- [ ] **Banda objetivo por grupo muscular** (`CLAUDE.md` §6.8): rango de series
      semanales editable por el usuario, pintado como banda de referencia detrás de
      cada barra.
- [ ] Los valores de partida se presentan como sugerencia editable, nunca como
      verdad establecida. Nada de etiquetar barras como "insuficiente" u "óptimo".
- [ ] Vista de tendencia por grupo a lo largo de las semanas: el volumen se juzga
      acumulado, no por una semana suelta.
- [ ] Las series de un ejercicio sustituido cuentan para el grupo del sustituto.
- [ ] Aviso al importar una rutina si algún grupo queda muy descompensado.
- [ ] Ejercicios sin grupo muscular asignado: pedirlo antes de calcular, no
      excluirlos en silencio de la cuenta.

**Hecho cuando:** veo que llevo 18 series de deltoide lateral esta semana y 4 de
tríceps, y decido si eso es lo que quiero.

---

## Fase 7 — Notificaciones push

Objetivo: que el móvil avise sin abrir la app.

- [ ] Generar VAPID keys y añadirlas a las variables de entorno.
- [ ] `POST /api/push/subscribe`: guardar la suscripción del navegador.
- [ ] Handler `push` y `notificationclick` en `sw.js`.
- [ ] Pantalla de ajustes: activar notificaciones, con el aviso explícito de que en
      iPhone hace falta tener la PWA en la pantalla de inicio.
- [ ] Notificación de "toca subir de peso" tras cerrar una sesión.
- [ ] Recordatorio de pesaje (día y hora configurables) vía Vercel Cron.
- [ ] Manejar suscripciones caducadas: si el envío devuelve 410 o 404, borrar la fila.

**Hecho cuando:** me llega una notificación al móvil con la app cerrada.

---

## Fase 8 — Acabado

- [ ] Repaso de dark mode en todas las pantallas.
- [ ] Transiciones y micro-interacciones, con `prefers-reduced-motion` respetado.
- [ ] Estados vacíos, de carga y de error en todas las pantallas. Los errores dicen
      qué ha pasado y qué hacer, no piden perdón.
- [ ] Accesibilidad: foco visible, etiquetas en los campos, contraste suficiente.
- [ ] Exportar todos mis datos a JSON o CSV.

---

## Backlog (no construir sin pedirlo)

- Gráfica de volumen por grupo muscular y por semana → **hecho en la Fase 6**.
- **Modo offline** en el gimnasio: cola local de series con IndexedDB y sincronización
  al recuperar cobertura. Era "ideal pero no en el MVP".
- Fotos de progreso, con comparativa entre fechas.
- Mediciones corporales: cintura, brazo, pierna, pecho.
- **1RM estimado (fórmula de Epley) por ejercicio.** Al cambiar de rango entre
  ciclos (6-8 → 10-12), el peso bruto deja de ser comparable y la progresión real
  se vuelve invisible. Un e1RM da una línea continua a través de los mesociclos.
- **Cruzar peso corporal con fuerza:** superponer la línea de peso corporal con la
  de e1RM, para ver si al subir de peso sube la fuerza o solo el peso. Depende de
  tener antes el e1RM.
- Plantilla de Excel descargable que evite el bug de las fechas de origen.
