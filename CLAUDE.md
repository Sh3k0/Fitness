# CLAUDE.md — Fit Tracker

Contexto permanente del proyecto. Léelo al empezar cualquier sesión.
El plan por fases está en `ROADMAP.md`. La rutina real del usuario, ya parseada,
está en `routine-seed.json`.

---

## 1. Qué es esto

Una PWA personal de seguimiento fitness que sustituye a dos apps Android separadas.
Un solo usuario (el desarrollador es el usuario). Debe funcionar igual de bien en
Android y en iPhone, porque usa ambos.

Dos módulos:

1. **Báscula** — registro manual de los datos de una báscula Xiaomi que no sincroniza
   con nada. Se anotan a mano tras cada pesaje y se ve la evolución.
2. **Entrenamiento** — rutina importada desde Excel, registro de series durante el
   entreno, y progresión automática de cargas semana a semana.

Restricción dura: **coste cero**. Nada de servidores de pago.

---

## 2. Stack

| Pieza | Elección |
|---|---|
| Framework | Next.js 16 (App Router) + React 19 + TypeScript |
| Estilos | Tailwind CSS 4 |
| BD | Postgres gestionado en Neon (free tier) |
| ORM | Prisma 7 |
| Auth | Auth.js v5 (`next-auth@beta`), provider Credentials (email + contraseña, bcrypt) |
| Push | Web Push API (VAPID) + service worker propio |
| Hosting | Vercel (free tier) |
| Gráficas | Recharts |
| Parseo Excel | SheetJS (`xlsx`) |

Variables de entorno necesarias: `DATABASE_URL`, `NEXTAUTH_SECRET`, `NEXTAUTH_URL`,
`VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `NEXT_PUBLIC_VAPID_PUBLIC_KEY`.

### Notas de versión

El plan original fijaba Next 14 + NextAuth v4 + Tailwind 3. Se subió a las últimas
estables al arrancar la Fase 0, para no nacer dos majors por detrás. Consecuencias
que hay que tener presentes:

- **Tailwind 4 no usa `tailwind.config.ts`.** La configuración es CSS-first: los
  tokens del §3 viven en `@theme` dentro de `app/globals.css`.
- **Auth.js v5 está en beta** (`next-auth@5.0.0-beta.x`). Es la opción de facto para
  App Router, pero es beta de verdad: fija la versión y no actualices a ciegas.
- **Prisma 7** exige `output` explícito en el generador, usa `prisma.config.ts` y
  **obliga a pasar un driver adapter**: `new PrismaClient()` a secas ya no
  conecta. Ver `lib/prisma.ts`.
- **El proveedor de base de datos es intercambiable.** Se usa Neon, pero nada del
  código lo sabe: es solo `DATABASE_URL`. El plan original decía Supabase y se
  cambió porque su plan gratuito pausa el proyecto tras 7 días sin actividad y
  hay que reactivarlo a mano — mal asunto para una app que se abre en el
  gimnasio. Si algún día conviene volver, es cambiar esa variable.
- Next 15+ hace **asíncronos** `params`, `searchParams`, `cookies()` y `headers()`.
  Cualquier ejemplo de la web escrito para Next 14 fallará aquí si no los espera.

---

## 3. Diseño visual

Minimalista, tipo Apple. Contenido y datos por delante de la decoración.

- Fondo `#F5F5F7` claro / `#1C1C1E` oscuro. Nunca blanco ni negro puro.
- Texto `#1D1D1F` principal, `#6E6E73` secundario.
- Acento verde `#30D158` para progreso y confirmaciones.
- Acento naranja `#FF9F0A` **reservado exclusivamente** para "toca subir de peso".
  Si aparece en otro sitio pierde su significado.
- Tipografía Inter o `-apple-system`. Todos los números en `font-variant-numeric:
  tabular-nums`, para que los pesos no bailen al editarlos.
- Tarjetas con `border-radius` generoso (~20px), sombras muy suaves o ninguna.
- Dark mode, foco de teclado visible, `prefers-reduced-motion` respetado.

Está pensado para usarse **con una mano, de pie, en el gimnasio**: objetivos táctiles
grandes, acciones principales en la mitad inferior de la pantalla, nada de menús
anidados durante un entreno.

---

## 4. Modelo de datos

Decisión clave: existe un catálogo canónico `Exercise` separado de la instancia
`RoutineExercise` dentro de una rutina. **El historial de series cuelga del
`Exercise` canónico, no de la rutina.** Así, cuando el usuario empiece un ciclo
nuevo o importe otro Excel, la app sigue sabiendo cuánto movía en Hack Squat.

```prisma
model User {
  id           String @id @default(cuid())
  email        String @unique
  passwordHash String
  weighIns     WeighIn[]
  exercises    Exercise[]
  routines     Routine[]
  sessions     WorkoutSession[]
  pushSubs     PushSubscription[]
}

/// Un pesaje leído a mano de la báscula
model WeighIn {
  id           String   @id @default(cuid())
  userId       String
  user         User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  date         DateTime @default(now())
  weightKg     Float
  bodyFatPct   Float?
  muscleMassKg Float?
  boneMassKg   Float?
  waterPct     Float?
  visceralFat  Float?
  bmr          Int?
  bmi          Float?
  proteinPct   Float?
  metabolicAge Int?
  note         String?
  @@index([userId, date])
}

/// Catálogo canónico. Ancla del historial entre ciclos y rutinas.
model Exercise {
  id            String @id @default(cuid())
  userId        String
  user          User   @relation(fields: [userId], references: [id], onDelete: Cascade)
  name          String
  /// nombre en minúsculas y sin acentos, para deduplicar en la importación
  normalizedName String
  /// incremento por defecto que propone la app al subir peso (kg)
  defaultIncrementKg Float @default(2.5)

  /// músculo principal — cuenta como 1 serie de volumen
  primaryMuscle    MuscleGroup
  /// músculos secundarios — cuentan como 0,5 series cada uno
  secondaryMuscles MuscleGroup[]

  routineExercises RoutineExercise[]
  setLogs          SetLog[]
  @@unique([userId, normalizedName])
}

enum MuscleGroup {
  CUADRICEPS
  ISQUIOSURALES
  GLUTEOS
  GEMELOS
  ADUCTORES
  ABDUCTORES
  PECHO
  DORSAL
  TRAPECIO_ROMBOIDES
  DELTOIDE_ANTERIOR
  DELTOIDE_LATERAL
  DELTOIDE_POSTERIOR
  BICEPS
  TRICEPS
  ABDOMINALES
  ANTEBRAZO
  LUMBAR
}

/// Un mesociclo. Puede durar 1–5 semanas, lo decide el usuario.
model Routine {
  id        String   @id @default(cuid())
  userId    String
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  name      String
  isActive  Boolean  @default(true)
  createdAt DateTime @default(now())
  days      RoutineDay[]
}

model RoutineDay {
  id        String @id @default(cuid())
  routineId String
  routine   Routine @relation(fields: [routineId], references: [id], onDelete: Cascade)
  name      String   // "Día 1", "Día 2"...
  order     Int      // 1..6, define la rotación
  exercises RoutineExercise[]
  sessions  WorkoutSession[]
}

model RoutineExercise {
  id                 String @id @default(cuid())
  dayId              String
  day                RoutineDay @relation(fields: [dayId], references: [id], onDelete: Cascade)
  exerciseId         String
  exercise           Exercise @relation(fields: [exerciseId], references: [id])
  order              Int
  targetSets         Int
  repMin             Int?     // null si isAmrap
  repMax             Int?     // null si isAmrap
  isAmrap            Boolean  @default(false)  // "Máx" en el Excel
  intensityTechnique String?  // "LP", "LP last", "LS Kelso", "3LP", "2LP"
  setLogs            SetLog[]
}

model WorkoutSession {
  id        String   @id @default(cuid())
  userId    String
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  dayId     String
  day       RoutineDay @relation(fields: [dayId], references: [id], onDelete: Cascade)
  date      DateTime @default(now())
  completed Boolean  @default(false)
  setLogs   SetLog[]
  @@index([userId, date])
}

model SetLog {
  id                String @id @default(cuid())
  sessionId         String
  session           WorkoutSession @relation(fields: [sessionId], references: [id], onDelete: Cascade)
  /// referencia canónica: así el historial sobrevive a cambios de rutina
  exerciseId        String
  exercise          Exercise @relation(fields: [exerciseId], references: [id])
  /// contexto dentro de la rutina en la que se hizo (puede quedar huérfano)
  routineExerciseId String?
  routineExercise   RoutineExercise? @relation(fields: [routineExerciseId], references: [id], onDelete: SetNull)
  setNumber         Int
  weightKg          Float
  reps              Int
  note              String?
  createdAt         DateTime @default(now())
  @@index([exerciseId, createdAt])
}

model PushSubscription {
  id       String @id @default(cuid())
  userId   String
  user     User   @relation(fields: [userId], references: [id], onDelete: Cascade)
  endpoint String @unique
  p256dh   String
  auth     String
}
```

La autenticación usa **estrategia JWT**, así que no hacen falta las tablas
`Account`/`Session` de Auth.js. Si algún día se añade un provider OAuth, habrá que
crearlas.

---

## 5. El Excel del usuario y su trampa

> ⚠️ **Esta rutina es un ejemplo, no la que el usuario entrena hoy.** Sirve como
> caso real para probar el importador —trae la corrupción de fechas, los nombres
> duplicados y las técnicas de intensidad—, pero no la des por vigente ni
> siembres la BD con ella como si fuera la rutina activa. La de verdad entrará
> por la pantalla de importación de la Fase 3.

Fichero original: `Copia_de_Entreno_salud.xlsx`, hoja `Hoja 1`. La segunda hoja
(`Copia de Hoja 1`) es un borrador desordenado: **ignórala**.

Estructura: bloques verticales separados por una fila vacía. Cada bloque empieza con
una fila de cabecera `Ejercicio | Sets | Reps | Int | Semana 1..5` y es **un día de
entreno**. Hay 6 bloques → rotación de 6 días (pierna y torso alternos).

Las columnas `Semana 1..5` están vacías: ahí es donde el usuario apuntaba a mano. La
app las sustituye, no hay que importarlas.

### ⚠️ Los rangos de repeticiones están corrompidos como fechas

Excel/Sheets autoconvirtió `6-8`, `8-10` y `10-12` en fechas con formato `d-m`.
El importador **debe** revertirlo:

```ts
// celda de tipo fecha → el rango original era "día-mes"
if (cell instanceof Date) {
  repMin = cell.getDate();    // 2026-08-06 → 6
  repMax = cell.getMonth()+1; // 2026-08-06 → 8   ⇒ "6-8"
}
```

Comprobado: `2026-08-06`→`6-8`, `2026-10-08`→`8-10`, `2026-12-10`→`10-12`.
Sobrevivieron como texto `15-20`, `12-15` y `Máx`, porque no eran fechas válidas.

**No hay que arreglar el Excel.** El importador tiene que tolerar ambos formatos,
porque el usuario seguirá editando el fichero en Sheets y el bug reaparecerá.

`routine-seed.json` ya contiene los 6 días y 45 ejercicios con los rangos corregidos.
Úsalo como **fixture de los tests del importador** y, si hace falta, como datos de
prueba en desarrollo. No como la rutina activa del usuario (ver el aviso de arriba).

### Columna "Int"

Técnicas de intensidad. Valores encontrados: `LP` (lengthened partials), `LP last`,
`LS Kelso`, `3LP`, `2LP`. La app **no interpreta** su significado: los guarda y los
muestra como etiqueta discreta junto al ejercicio. No afectan a la progresión.

---

## 6. Reglas de negocio

### 6.1 Qué día toca hoy

Rotación, no días fijos de la semana. El día propuesto es
`(orden del último día completado % díasDelCiclo) + 1`. Siempre editable: si el
usuario quiere saltarse uno, puede elegir otro día a mano.

**Un ciclo dura más de una semana.** El usuario entrena unas 3 veces por semana,
así que una rutina de 6 días tarda **unas dos semanas** en completarse, y un
ejercicio concreto vuelve a tocar cada ~2 semanas.

Esto no afecta a la fórmula de rotación —que es agnóstica al calendario a
propósito— pero condiciona todo lo que se mida "por semana". Tenlo presente en
§6.4 (cuántas sesiones tarda en detectarse un estancamiento) y en §6.7 y §6.8
(el volumen semanal oscila si el ciclo no encaja en la semana). El número de
sesiones por semana **no es fijo**: unas semanas son 2 y otras 4, así que no lo
codifiques como constante ni asumas que el ciclo dura exactamente 14 días.

### 6.2 Peso precargado

Al abrir un ejercicio, cada serie viene con el campo de peso **ya relleno** con el
peso de la última vez que se hizo ese ejercicio (valor real y editable, no un
placeholder gris).

Las repeticiones de la última vez se muestran como **texto fantasma**: gris claro,
al lado del input, como referencia. Nunca como valor precargado del input de reps
— las reps se meten siempre a mano.

### 6.3 Progresión de carga

> Si en la última sesión de ese ejercicio se alcanzó el **extremo alto del rango en
> todas las series**, toca subir de peso.

Ejemplo: rango 8–12, series de 14/13/12 → todas ≥12 → subir.
Si alguna serie se queda corta, se mantiene el mismo peso.

Cuando toca subir, la app **propone** un peso nuevo (último peso +
`exercise.defaultIncrementKg`, 2,5 kg por defecto) en el input, ya escrito y
editable. El usuario ajusta si el gimnasio no tiene ese disco. El incremento que
acabe usando se guarda como nuevo `defaultIncrementKg` de ese ejercicio, para que
la propuesta mejore con el tiempo.

Además se lanza un aviso naranja: *"Toca subir de peso"*.

**Ejercicios `isAmrap` (los "Máx"):** solo se registran reps y peso. No se calcula
progresión, no se propone subida, no salta aviso.

### 6.4 Detección de estancamiento

La regla anterior solo sabe subir. Falta la otra mitad: detectar cuándo un ejercicio
lleva tiempo parado.

Un ejercicio está **estancado** cuando, durante N sesiones consecutivas (N = 3 por
defecto, configurable), se cumplen las dos cosas:

- no se alcanzó el tope del rango en todas las series, y
- el peso no subió respecto a la sesión anterior.

Al detectarlo, la app lo marca en la vista del ejercicio y ofrece contexto, no
órdenes: cuántas sesiones lleva parado, el histórico de esas sesiones y las notas
que se escribieron en ellas (a menudo la explicación está ahí: "hombro molestando",
"dormí fatal"). Las decisiones —bajar peso, cambiar de ejercicio, descargar— las
toma el usuario.

No aplica a ejercicios `isAmrap`: sin rango no hay tope que alcanzar.

Aviso discreto, en gris o azul. **El naranja sigue reservado** en exclusiva para
"toca subir de peso" (§3).

### 6.5 Historial entre ciclos

El usuario a veces hace 1 semana, a veces 3, a veces 5, y luego reinicia el ciclo.
**Al empezar un ciclo nuevo el historial no se pierde**: como `SetLog` apunta al
`Exercise` canónico, "la última vez que hice Hack Squat" se resuelve buscando el
`SetLog` más reciente de ese `exerciseId`, sin filtrar por rutina ni por ciclo.

Es la razón de ser del catálogo `Exercise`. No la rompas metiendo el historial
dentro de `Routine`.

### 6.6 Identificar ejercicios repetidos (deduplicación)

El mismo ejercicio aparece en varios días y el usuario lo escribe distinto cada vez.
Si no se unifican, el historial se parte y la progresión deja de funcionar.

Pero **parecido no significa igual**. Verificado sobre la rutina real:

| Par | ¿Mismo ejercicio? |
|---|---|
| `Hip Thrust` / `Hip thrust` | Sí — solo cambia una mayúscula |
| `Machine Incline Press` / `Incline Machine Press` | Sí — mismas palabras, otro orden |
| `Hack Squat` / `Sissy Hack Squat` | **No** — ejercicios distintos |
| `Cuffed` / `DB` / `Machine Lateral Raise` | **No** — tres ejercicios distintos |
| `Lying Leg Curl` / `Seated Leg Curl` | **No** — cambia el ángulo de cadera |
| `Lat Pulldown` / `Lat Pulldown (Triangle)` | Lo decide el usuario |

Un umbral de similitud a secas fusionaría los cuatro últimos, que es peor que no
deduplicar nada: mezclaría los pesos de dos ejercicios diferentes y arruinaría la
progresión de ambos. Por eso, tres niveles:

1. **Coincidencia exacta tras normalizar** (minúsculas, sin acentos, sin paréntesis,
   espacios colapsados) → unificar en silencio. Caso `Hip Thrust` / `Hip thrust`.
2. **Mismo conjunto de palabras en otro orden** (índice de Jaccard = 1,00) →
   proponer la fusión **marcada por defecto** en la pantalla de revisión.
   Caso `Machine Incline Press` / `Incline Machine Press`.
3. **Similitud alta pero no total** (Jaccard ≥ 0,5 o ratio de secuencia ≥ 0,75) →
   mostrar como pregunta, **desmarcada por defecto**: *"¿Es el mismo que X?"*.

**Nunca fusiones automáticamente en los niveles 2 y 3.** La decisión es del usuario y
se toma en la previsualización de la importación, antes de escribir nada en la BD.

Las fusiones aceptadas se recuerdan como alias del `Exercise` canónico, para no
volver a preguntar en la siguiente importación. Y toda fusión debe poder deshacerse.

### 6.7 Volumen por grupo muscular

Al dar de alta un ejercicio **nuevo** (solo la primera vez), la app pide su músculo
principal y, opcionalmente, los secundarios. Se propone una sugerencia a partir del
nombre (`lateral raise` → deltoide lateral; `leg curl` → isquiosurales; `pec deck` →
pecho), pero **siempre la confirma el usuario**: la sugerencia va escrita en el
selector, no aplicada a ciegas.

Conteo de series, convención estándar en hipertrofia (*fractional set counting*):

- Músculo principal: **1 serie**.
- Cada músculo secundario: **0,5 series**.

Ejemplo: 3 series de Lat Pulldown (principal dorsal, secundario bíceps) = 3 series
de dorsal + 1,5 de bíceps.

Métrica principal: **series semanales por grupo muscular**, que es la que de verdad
gobierna el estímulo. Se calcula sobre `SetLog` reales (lo que se hizo), nunca sobre
`targetSets` (lo que estaba planificado).

Esto también da un aviso útil: al importar una rutina, avisar si algún grupo se queda
muy por debajo o muy por encima del resto.

### 6.8 Banda objetivo de volumen

Un número suelto de series no dice nada. Cada grupo muscular tiene un **rango
objetivo** de series semanales (mínimo y máximo) y la gráfica pinta esa banda de
referencia detrás de la barra. Así se lee de un vistazo si un grupo se queda corto,
está dentro o se pasa.

Los rangos los define el usuario, por grupo muscular. La app puede ofrecer un valor
de partida, pero **presentado como punto de partida editable, nunca como verdad
establecida**: el volumen óptimo depende de la persona y del momento, y las cifras
que circulan están lejos de haber sido zanjadas. Nada de etiquetar barras como
"insuficiente" u "óptimo".

Además de la semana en curso, tendencia del grupo a lo largo de las semanas: el
volumen se juzga por acumulación, no por una semana aislada.

### 6.9 Sustituir un ejercicio a mitad de sesión

La máquina está ocupada y se hace otro ejercicio. Sin esto, cada sustitución deja un
agujero en el volumen de la semana.

Botón "Sustituir" en el ejercicio durante la sesión: se elige otro del catálogo o se
crea uno nuevo (pidiendo su grupo muscular, como cualquier alta). El `SetLog`
resultante apunta al `Exercise` **realmente hecho**, mientras `routineExerciseId`
sigue apuntando al hueco planificado.

El esquema ya lo soporta sin cambios: **una sustitución es exactamente el caso en el
que `setLog.exerciseId` no coincide con el `exerciseId` de su `routineExercise`.**
No hace falta ningún campo extra para detectarlas.

Consecuencias que hay que respetar:

- El volumen cuenta para los grupos musculares del ejercicio **sustituto**.
- El historial y la progresión del sustituto se alimentan con normalidad.
- El ejercicio planificado **no** cuenta como estancado: no se hizo, no falló.
- En el resumen de la sesión se ve qué se cambió y por qué (nota).

### 6.10 Notas

Campo de notas libre por ejercicio dentro de una sesión ("la máquina 3 estaba
ocupada", "molestia en hombro"). Se muestra la nota anterior de ese ejercicio,
colapsada.

---

## 7. Notificaciones push

- VAPID keys con `npx web-push generate-vapid-keys`.
- La suscripción del navegador se guarda en `PushSubscription`.
- Casos de uso iniciales: aviso de "toca subir de peso" y recordatorio de pesaje.
- **En iPhone los push solo funcionan si la PWA está añadida a la pantalla de
  inicio.** Safari no da push a pestañas normales. Hay que explicárselo al usuario
  en la pantalla de ajustes, no dejar que falle en silencio.
- Los push se envían desde route handlers de Next.js con `web-push`.

---

## 8. Convenciones de código

- Server Components por defecto; `"use client"` solo donde haya estado o eventos.
- Validación de toda entrada con Zod en los route handlers.
- Toda ruta de API comprueba sesión y filtra por `userId`. Nunca confíes en un id
  que venga del cliente.
- Pesos siempre en **kg**, `Float`. Fechas siempre en UTC en BD, formateadas en
  cliente con `date-fns`.
- La lógica de progresión vive en `lib/progression.ts`, pura y testeada aparte de
  React. Es el corazón de la app: no la disperses por los componentes.
- Copy de interfaz en español, tono llano, frases en imperativo
  ("Guardar pesaje", no "Enviar").

---

## 9. Fuera de alcance por ahora

Están en el backlog, al final del `ROADMAP.md`. No los construyas salvo que se
pidan explícitamente:

- Modo offline en el gimnasio (deseable, pero no en el MVP; no cierres la puerta:
  mantén la escritura de series como una única llamada encolable).
- Fotos de progreso.
- Mediciones corporales (cintura, brazo, pierna).
- Multiusuario o compartir rutinas.
- Sincronización automática con la báscula.
