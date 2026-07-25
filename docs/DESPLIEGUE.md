# Poner Fit Tracker en marcha: Neon + Vercel

Guía para dejar la app funcionando en el móvil. Las dos cosas son gratis y
ninguna pide tarjeta.

Cuenta con **15–20 minutos** la primera vez.

---

## 0. Si vienes de Firebase, esto es distinto

| Firebase | Aquí |
|---|---|
| Un SDK en el cliente habla con la base de datos | **El navegador nunca toca la base de datos.** Solo el servidor de Next se conecta |
| Las reglas de seguridad protegen los datos | La protección la hace nuestro código: sesión + filtro por `userId` |
| Configuras el SDK con un objeto de claves | Configuras **una cadena de conexión** de Postgres |
| `firestore.collection(...)` | SQL, a través de Prisma |

Consecuencia práctica: de todo lo que te ofrezca el proveedor, aquí **solo
necesitas la cadena de conexión**. No hay claves de API, ni SDK de cliente, ni
reglas que escribir.

Y algo que en Firebase no existe: Postgres tiene un número limitado de conexiones
simultáneas. De ahí que haya dos cadenas y no una (§2).

### Por qué Neon y no Supabase

Los dos son Postgres gestionado y gratis, y a la app le da igual: es la misma
`DATABASE_URL`. Se eligió Neon por dos motivos concretos:

- **Supabase pausa los proyectos gratuitos tras 7 días sin actividad en la base
  de datos**, y hay que reactivarlos a mano desde su panel. Para esta app es
  malo: vuelves de dos semanas de vacaciones, abres la app en el gimnasio entre
  series, y está muerta. Neon en cambio **suspende** el cómputo y lo **despierta
  sola** en la siguiente petición.
- La conexión directa de Supabase solo resuelve por **IPv6** salvo que pagues el
  add-on de IPv4. Si tu conexión no tiene IPv6, falla con un error que no
  menciona IPv6 por ningún lado. Neon no tiene ese problema.

Si algún día prefieres cambiar de proveedor (Supabase, Vercel Postgres, uno
propio), es **solo la `DATABASE_URL`**: no hay nada en el código atado a Neon.

---

## 1. Crear la base de datos

1. Entra en [neon.com](https://neon.com) y crea una cuenta (vale la de GitHub).
   No pide tarjeta.
2. **Create project**. Nombre `fit-tracker`, y elige la región más cercana
   (para España, `Europe (Frankfurt)`).
3. Al terminar te enseña la cadena de conexión. **Cópiala con el botón**, no la
   escribas a mano.

Y ya. No hay que crear tablas ni tocar nada más en el panel: de eso se encarga
Prisma en el paso 3.

---

## 2. Las dos cadenas de conexión

En el panel de Neon, en **Connect**, hay un interruptor de **Connection
pooling**. Según cómo esté, te da una cadena u otra, y se diferencian en una sola
cosa: la palabra **`-pooler`** en el host.

```
Directa:  postgresql://...@ep-algo-1234.eu-central-1.aws.neon.tech/neondb?sslmode=require
Pooled:   postgresql://...@ep-algo-1234-pooler.eu-central-1.aws.neon.tech/neondb?sslmode=require
                                        ↑↑↑↑↑↑↑
```

| Cadena | Dónde va | Por qué |
|---|---|---|
| **Directa** (sin `-pooler`) | Tu `.env.local` | Crear tablas necesita una conexión completa |
| **Pooled** (con `-pooler`) | Vercel | Cada petición serverless abre una conexión; sin pooler se agotan |

No es una manía de Neon: es la misma distinción que hacen todos los Postgres
gestionados. La diferencia aquí es que **las dos funcionan por IPv4** y se
distinguen a simple vista.

> Si ves en algún tutorial que hay que añadir `?pgbouncer=true` a la cadena
> pooled: eso es para el motor propio de Prisma. Este proyecto usa el adaptador
> `@prisma/adapter-pg`, que no lo necesita. Ponerlo tampoco rompe nada
> (comprobado: `pg` lo ignora), pero no hace falta.

---

## 3. Configurar el proyecto en local

Copia la plantilla:

```bash
cp .env.example .env.local
```

Y rellena en `.env.local`:

```bash
# La cadena DIRECTA, la que NO lleva "-pooler"
DATABASE_URL="postgresql://...@ep-algo-1234.eu-central-1.aws.neon.tech/neondb?sslmode=require"

NEXTAUTH_URL="http://localhost:3000"
```

El secreto de sesión lo generas tú:

```bash
openssl rand -base64 32
```

y lo pones en `NEXTAUTH_SECRET`. (Auth.js v5 acepta también `AUTH_SECRET`; son
alias y basta con **una** de las dos — comprobado.)

Ahora crea las tablas y tu usuario:

```bash
npx prisma db push
npm run create-user -- tu@email.com 'tu contraseña'
```

`db push` debe decir *"Your database is now in sync with your Prisma schema"*. En
el panel de Neon, en **Tables**, aparecerán las 9.

No hay pantalla de registro a propósito: esta app tiene un solo usuario, y una
pantalla de alta pública sería una puerta abierta sin ninguna ventaja.

---

## 4. Comprobar antes de desplegar

```bash
npm run dev
```

Abre `http://localhost:3000`, entra con tus credenciales y registra un pesaje de
prueba. Compruébalo en **Tables** en el panel de Neon: la fila está ahí.

**Si esto no funciona, no sigas al paso 5.** Un fallo aquí es de la base de
datos, y en Vercel lo tendrás igual pero con menos información para depurarlo.

---

## 5. Desplegar en Vercel

1. [vercel.com](https://vercel.com), entra con tu cuenta de GitHub.
2. **Add New → Project** e importa este repositorio.
3. Vercel detecta Next.js solo. No cambies nada del build.
4. Antes de pulsar Deploy, abre **Environment Variables** y añade:

| Variable | Valor |
|---|---|
| `DATABASE_URL` | La cadena **pooled**, la que lleva `-pooler` |
| `NEXTAUTH_SECRET` | El mismo que generaste antes |
| `NEXTAUTH_URL` | `https://tu-proyecto.vercel.app` |

Tres, y ya está. No hace falta `AUTH_TRUST_HOST`: Auth.js lo activa solo al
detectar la variable `VERCEL`, que Vercel define por su cuenta.

> Marca las tres para **Production, Preview y Development**. `lib/prisma.ts` crea
> el cliente al cargar el módulo, así que `DATABASE_URL` tiene que existir
> también **durante el build**, no solo cuando la app corre.

`NEXTAUTH_URL` no la sabes hasta el primer despliegue. Pon algo, despliega, mira
qué dominio te ha dado Vercel, corrígela y vuelve a desplegar.

5. **Deploy**.

Cuando termine, abre la URL en el móvil y entra. Ya lo tienes.

> Neon tiene también una integración con Vercel que sincroniza las variables
> sola. Funciona, pero define sus propios nombres (`POSTGRES_URL` y compañía) y
> luego hay que mapearlos. Para tres variables, ponerlas a mano es más rápido y
> se entiende mejor.

---

## 6. Cuando algo falle

**`Can't reach database server`**
Comprueba que copiaste la cadena entera, incluido el `?sslmode=require` del
final. Neon exige TLS.

**La primera petición del día tarda unos segundos**
Es normal y es el precio del plan gratuito: Neon suspende el cómputo tras 5
minutos de inactividad y lo despierta al llegar una petición. Despierta sola, no
hay que tocar nada.

**El build de Vercel falla con `Cannot find module './generated/prisma/client'`**
Falta el script `postinstall` en `package.json`. Está puesto, pero si alguien lo
quita, esto es lo que pasa: el cliente de Prisma se genera, no se versiona, y sin
ese script Vercel nunca lo genera.

**Errores de *prepared statements* en producción**
Es cosa de la cadena pooled. Cambia la `DATABASE_URL` de Vercel a la directa.
Para un solo usuario la diferencia de conexiones no importa.

**`prisma db push` se queda colgado o falla raro**
Asegúrate de estar usando la cadena **directa** y no la pooled. Las operaciones
de esquema necesitan una conexión completa.

---

## Después

Con esto quedan cerradas las dos casillas pendientes de la Fase 0 en
`ROADMAP.md`. La siguiente es la **Fase 2**, que convierte la app en PWA
instalable — la que hace que el icono aparezca en la pantalla de inicio y, de
paso, es requisito para que los push funcionen en iPhone.
