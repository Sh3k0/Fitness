# Poner Fit Tracker en marcha: Supabase + Vercel

Guía para dejar la app funcionando en el móvil. Las dos cosas son gratis y no
piden tarjeta.

Cuenta con **20–30 minutos** la primera vez. El paso donde se atasca todo el
mundo es elegir la cadena de conexión (§3): si lees solo una sección, que sea esa.

---

## 0. Si vienes de Firebase, esto es distinto

| Firebase | Supabase (aquí) |
|---|---|
| Un SDK en el cliente habla con la base de datos | **El navegador nunca toca la base de datos.** Solo el servidor de Next se conecta |
| Las reglas de seguridad protegen los datos | La protección la hace nuestro código: sesión + filtro por `userId` |
| Configuras el SDK con un objeto de claves | Configuras **una cadena de conexión** de Postgres |
| `firestore.collection(...)` | SQL, a través de Prisma |

Consecuencia práctica: **de todo lo que Supabase te ofrezca, aquí solo necesitas
la cadena de conexión.** La `anon key`, la `service_role key` y el apartado de
Authentication no se usan en este proyecto — tenemos nuestro propio login. Si un
tutorial de internet te dice que copies la `anon key`, ese tutorial es para otra
arquitectura.

Y algo que en Firebase no existe: Postgres tiene un número limitado de
conexiones simultáneas. De ahí el lío de los *poolers* del paso 3.

---

## 1. Crear el proyecto en Supabase

1. Entra en [supabase.com](https://supabase.com) y crea una cuenta.
2. **New project**. Ponle nombre (`fit-tracker`), elige la región más cercana
   (para España, `West EU (Ireland)` o `Central EU (Frankfurt)`).
3. Supabase genera una **contraseña de base de datos**.

> ⚠️ **Guarda esa contraseña ahora, en tu gestor de contraseñas.** No se vuelve a
> mostrar. Se puede regenerar, pero entonces hay que cambiarla en `.env.local` y
> en Vercel, y es un rato tonto.
>
> Si la contraseña lleva caracteres raros (`@`, `:`, `/`, `#`), tendrás que
> codificarlos al meterla en la URL. Te ahorras el problema pidiendo a Supabase
> una contraseña solo con letras y números.

El proyecto tarda un par de minutos en aprovisionarse.

---

## 2. Aplicar el esquema

Cuando esté listo, Supabase te da una base de datos **vacía**. Nuestras 9 tablas
las crea Prisma a partir de `prisma/schema.prisma`. No hay que escribir SQL ni
tocar el editor de tablas del panel.

Antes, hay que elegir bien la cadena de conexión.

---

## 3. La cadena de conexión: hay tres, y no dan igual

En el panel, arriba, botón **Connect**. Verás tres cadenas. Se parecen mucho y
hacen cosas distintas:

| Cadena | Puerto | Para qué la usamos |
|---|---|---|
| **Session pooler** | 5432 | **Tu `.env.local`**: `prisma db push` y `create-user` |
| **Transaction pooler** | 6543 | **Vercel** |
| **Direct connection** | 5432 | **Nada.** Ver abajo |

### Por qué la conexión directa no sirve

Parece la opción obvia — es la más simple — y es la que más tiempo hace perder:

**El host directo (`db.[REF].supabase.co`) solo resuelve a IPv6.** Si tu conexión
a internet no tiene IPv6, falla. Y falla con un `Can't reach database server` que
no menciona IPv6 por ningún lado, así que te pasas media hora revisando la
contraseña. Que sea accesible por IPv4 es un add-on de pago que no está en el
plan gratuito.

Los dos *poolers* (`...pooler.supabase.com`) funcionan por IPv4 en todos los
planes. Por eso usamos esos, siempre.

### Por qué dos poolers distintos

- **Session (5432)**: te da una conexión completa, con todas las funciones de
  Postgres. Hace falta para crear tablas (`prisma db push`).
- **Transaction (6543)**: reaprovecha conexiones de forma agresiva. Es lo
  adecuado para Vercel, donde cada petición puede arrancar una instancia nueva y
  agotarías el límite de conexiones en un rato.

> Si has leído en algún sitio que el 6543 vale para modo sesión: eso se retiró en
> **febrero de 2025**. Hoy 6543 es solo modo transacción.

**Copia las cadenas del panel con el botón de copiar, no las escribas a mano.**
El usuario del pooler es `postgres.[REF]`, no `postgres` — es un error muy fácil
de cometer y da un `password authentication failed` que parece de contraseña.

---

## 4. Configurar el proyecto en local

Copia la plantilla y rellénala:

```bash
cp .env.example .env.local
```

En `.env.local`:

```bash
# La del SESSION pooler, puerto 5432
DATABASE_URL="postgresql://postgres.[REF]:[CONTRASEÑA]@aws-0-[REGION].pooler.supabase.com:5432/postgres"

NEXTAUTH_URL="http://localhost:3000"
```

El secreto de sesión lo generas tú:

```bash
openssl rand -base64 32
```

y lo pones en `NEXTAUTH_SECRET`. (Auth.js v5 acepta también `AUTH_SECRET`; son
alias del mismo valor y basta con **una** de las dos — comprobado.)

Ahora crea las tablas y tu usuario:

```bash
npx prisma db push
npm run create-user -- tu@email.com 'tu contraseña'
```

`db push` debe decir *"Your database is now in sync with your Prisma schema"*. Si
quieres verlas, en el panel de Supabase → **Table Editor** aparecerán las 9.

No hay pantalla de registro a propósito: esta app tiene un solo usuario, y una
pantalla de alta pública sería una puerta abierta sin ninguna ventaja.

---

## 5. Comprobar antes de desplegar

```bash
npm run dev
```

Abre `http://localhost:3000`, entra con tus credenciales y registra un pesaje de
prueba. Compruébalo en el **Table Editor** de Supabase: la fila está ahí.

**Si esto no funciona, no sigas al paso 6.** Un fallo aquí es de la base de
datos, y en Vercel lo tendrás igual pero con menos información para depurarlo.

---

## 6. Desplegar en Vercel

1. [vercel.com](https://vercel.com), entra con tu cuenta de GitHub.
2. **Add New → Project** e importa este repositorio.
3. Vercel detecta Next.js solo. No cambies nada del build.
4. Antes de pulsar Deploy, abre **Environment Variables** y añade:

| Variable | Valor |
|---|---|
| `DATABASE_URL` | La del **transaction pooler**, puerto **6543** |
| `NEXTAUTH_SECRET` | El mismo que generaste antes |
| `NEXTAUTH_URL` | `https://tu-proyecto.vercel.app` |

Tres, y ya está. No hace falta `AUTH_TRUST_HOST`: Auth.js lo activa solo cuando
detecta la variable `VERCEL`, que Vercel define por su cuenta.

> Marca las tres para **Production, Preview y Development**. `lib/prisma.ts` crea
> el cliente al cargar el módulo, así que `DATABASE_URL` tiene que existir
> también **durante el build**, no solo cuando la app corre.

`NEXTAUTH_URL` no la sabes hasta el primer despliegue. Pon algo, despliega, mira
qué dominio te ha dado Vercel, corrígela y vuelve a desplegar.

5. **Deploy**.

Cuando termine, abre la URL en el móvil y entra. Ya lo tienes.

---

## 7. Cuando algo falle

**`Can't reach database server`**
Casi siempre es la conexión directa y el IPv6. Comprueba que tu `DATABASE_URL`
contiene `pooler.supabase.com` y no `db.[REF].supabase.co`.

**`password authentication failed for user "postgres"`**
Fíjate en el usuario: en las cadenas del pooler es `postgres.[REF]`, con el punto
y la referencia del proyecto. Si es solo `postgres`, has copiado la directa. Y si
tu contraseña tiene `@`, `:`, `/` o `#`, hay que codificarlos en la URL.

**El build de Vercel falla con `Cannot find module './generated/prisma/client'`**
Falta el script `postinstall` en `package.json`. Está puesto, pero si alguien lo
quita, esto es lo que pasa: el cliente de Prisma se genera, no se versiona, y sin
ese script Vercel nunca lo genera.

**Errores de *prepared statements* en producción**
Es cosa del pooler de transacción. Cambia la `DATABASE_URL` de Vercel al session
pooler (5432). Para un solo usuario la diferencia de escalabilidad da igual.

**El proyecto de Supabase se ha pausado**
El plan gratuito pausa los proyectos tras una semana sin actividad. Se reactiva
desde el panel con un botón. Si vas a estar sin usarlo, cuenta con ese paso.

---

## Después

Con esto quedan cerradas las dos casillas pendientes de la Fase 0 en
`ROADMAP.md`. La siguiente es la **Fase 2**, que convierte la app en PWA
instalable — la que hace que el icono aparezca en la pantalla de inicio y, de
paso, es requisito para que los push funcionen en iPhone.
