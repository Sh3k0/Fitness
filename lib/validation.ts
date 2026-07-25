import { z } from "zod";

/** Credenciales de acceso. Única puerta de entrada: no hay registro público. */
export const credentialsSchema = z.object({
  email: z.email({ message: "Escribe un email válido." }),
  password: z
    .string()
    .min(8, { message: "La contraseña tiene al menos 8 caracteres." }),
});

export type Credentials = z.infer<typeof credentialsSchema>;

/**
 * Normaliza lo que llega de un `<input>` antes de validarlo como número.
 *
 * Dos cosas que si no se hacen aquí acaban rompiendo cosas más adelante:
 *  - El usuario escribe "82,5", no "82.5". Con coma, `Number()` da NaN.
 *  - Un campo opcional vacío llega como "" y hay que tratarlo como ausente,
 *    no como cero: pesar 0 % de grasa y no haberlo anotado no son lo mismo.
 */
function aNumero(valor: unknown): unknown {
  if (valor === null || valor === undefined) return undefined;
  if (typeof valor === "number") return valor;
  if (typeof valor !== "string") return valor;

  const limpio = valor.trim().replace(",", ".");
  if (limpio === "") return undefined;

  const numero = Number(limpio);
  // Si no es convertible se devuelve el original, para que falle la validación
  // con un mensaje de tipo en vez de colarse como NaN.
  return Number.isNaN(numero) ? valor : numero;
}

/**
 * Los rangos son deliberadamente laxos: rechazan lo imposible, no lo
 * improbable. Un límite estrecho acaba impidiendo guardar una medición real, y
 * esto es un cuaderno de notas, no un validador clínico.
 */
const positivo = (max: number, etiqueta: string) =>
  z
    .number({ message: `${etiqueta}: escribe un número.` })
    .positive({ message: `${etiqueta}: tiene que ser mayor que cero.` })
    .max(max, { message: `${etiqueta}: ese valor no parece posible.` });

const porcentaje = (etiqueta: string) =>
  z
    .number({ message: `${etiqueta}: escribe un número.` })
    .min(0, { message: `${etiqueta}: no puede ser negativo.` })
    .max(100, { message: `${etiqueta}: no puede pasar de 100 %.` });

const entero = (max: number, etiqueta: string) =>
  z
    .number({ message: `${etiqueta}: escribe un número.` })
    .int({ message: `${etiqueta}: tiene que ser un número entero.` })
    .positive({ message: `${etiqueta}: tiene que ser mayor que cero.` })
    .max(max, { message: `${etiqueta}: ese valor no parece posible.` });

const opcional = <T extends z.ZodType>(esquema: T) =>
  z.preprocess(aNumero, esquema.optional());

/**
 * Una fecha de calendario ("2026-07-24") guardada a las **12:00 UTC**.
 *
 * A medianoche, cualquier huso al oeste de Greenwich desplaza el día hacia
 * atrás y el pesaje aparece fechado la víspera. Al mediodía hay 12 horas de
 * margen a cada lado, así que el día se mantiene en todo el planeta.
 */
export const fechaCalendario = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, { message: "La fecha no es válida." })
  .transform((valor) => new Date(`${valor}T12:00:00.000Z`));

/** Un pesaje. Solo el peso es obligatorio; lo demás depende de la báscula. */
export const weighInSchema = z.object({
  date: fechaCalendario,
  weightKg: z.preprocess(aNumero, positivo(500, "Peso")),
  bodyFatPct: opcional(porcentaje("Grasa")),
  muscleMassKg: opcional(positivo(500, "Masa muscular")),
  boneMassKg: opcional(positivo(50, "Masa ósea")),
  waterPct: opcional(porcentaje("Agua")),
  visceralFat: opcional(positivo(100, "Grasa visceral")),
  bmr: opcional(entero(10000, "Metabolismo basal")),
  bmi: opcional(positivo(100, "IMC")),
  proteinPct: opcional(porcentaje("Proteína")),
  metabolicAge: opcional(entero(150, "Edad metabólica")),
  note: z.preprocess(
    (v) => (typeof v === "string" && v.trim() === "" ? undefined : v),
    z.string().max(500, { message: "La nota es demasiado larga." }).optional(),
  ),
});

export type WeighInInput = z.infer<typeof weighInSchema>;

/** Para editar: todo opcional salvo lo que se envíe. */
export const weighInPatchSchema = weighInSchema.partial();
