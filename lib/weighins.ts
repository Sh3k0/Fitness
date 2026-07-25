/**
 * Lógica de los pesajes: pura, sin React y sin Prisma, para poder testearla
 * aparte. Mismo criterio que `lib/progression.ts` en CLAUDE.md §8.
 */

/** Lo mínimo que necesitan estas funciones. Acepta cualquier `WeighIn`. */
export type PuntoPesaje = {
  date: Date;
  weightKg: number;
};

const DIA_MS = 24 * 60 * 60 * 1000;

/** Orden cronológico ascendente. No muta la lista recibida. */
function ordenar<T extends { date: Date }>(pesajes: readonly T[]): T[] {
  return [...pesajes].sort((a, b) => a.date.getTime() - b.date.getTime());
}

export type PuntoMedia<T> = T & { media: number | null };

/**
 * Media móvil por **ventana de calendario**: para cada pesaje, la media de los
 * que caen en los `dias` anteriores, él incluido.
 *
 * Es deliberadamente por días y no por número de mediciones. El usuario se pesa
 * 2–3 veces por semana de forma irregular, así que "los últimos 7 registros"
 * puede abarcar dos semanas y media y suavizar cambios que sí ocurrieron.
 *
 * Cuando en la ventana solo cae el propio pesaje, `media` es `null` en vez de
 * su mismo peso. La media de un punto no es una media: dibujarla como tal haría
 * pasar por tendencia lo que es una medición suelta. La gráfica pinta ahí un
 * hueco, que es la verdad.
 */
export function movingAverage<T extends PuntoPesaje>(
  pesajes: readonly T[],
  dias = 7,
): PuntoMedia<T>[] {
  const ordenados = ordenar(pesajes);
  const ventanaMs = dias * DIA_MS;

  return ordenados.map((pesaje, i) => {
    const desde = pesaje.date.getTime() - ventanaMs;

    let suma = 0;
    let cuenta = 0;
    // Hacia atrás desde el punto actual; en cuanto se sale de la ventana, para.
    for (let j = i; j >= 0; j--) {
      const t = ordenados[j].date.getTime();
      if (t < desde) break;
      suma += ordenados[j].weightKg;
      cuenta++;
    }

    return {
      ...pesaje,
      media: cuenta >= 2 ? suma / cuenta : null,
    };
  });
}

export type PuntoDelta<T> = T & { delta: number | null };

/**
 * Añade a cada pesaje su variación respecto al cronológicamente anterior.
 * El más antiguo no tiene con qué compararse: su delta es `null`, no cero.
 */
export function withDeltas<T extends PuntoPesaje>(
  pesajes: readonly T[],
): PuntoDelta<T>[] {
  const ordenados = ordenar(pesajes);

  return ordenados.map((pesaje, i) => ({
    ...pesaje,
    delta: i === 0 ? null : pesaje.weightKg - ordenados[i - 1].weightKg,
  }));
}

export type GrupoMes<T> = {
  /** "2026-07", para usar como clave estable. */
  clave: string;
  /** Primer día del mes, para formatear con date-fns en el idioma que sea. */
  mes: Date;
  pesajes: T[];
};

/**
 * Agrupa por mes natural, del más reciente al más antiguo, que es como se lee
 * un historial: lo último, arriba.
 */
export function groupByMonth<T extends { date: Date }>(
  pesajes: readonly T[],
): GrupoMes<T>[] {
  const grupos = new Map<string, GrupoMes<T>>();

  for (const pesaje of ordenar(pesajes)) {
    const año = pesaje.date.getUTCFullYear();
    const mes = pesaje.date.getUTCMonth();
    const clave = `${año}-${String(mes + 1).padStart(2, "0")}`;

    let grupo = grupos.get(clave);
    if (!grupo) {
      grupo = { clave, mes: new Date(Date.UTC(año, mes, 1)), pesajes: [] };
      grupos.set(clave, grupo);
    }
    grupo.pesajes.push(pesaje);
  }

  return [...grupos.values()]
    .map((g) => ({ ...g, pesajes: g.pesajes.reverse() }))
    .reverse();
}

/** Rangos del selector de la pantalla de evolución. */
export const RANGOS = {
  "30d": { etiqueta: "30 días", dias: 30 },
  "3m": { etiqueta: "3 meses", dias: 90 },
  "1a": { etiqueta: "1 año", dias: 365 },
  todo: { etiqueta: "Todo", dias: null },
} as const;

export type ClaveRango = keyof typeof RANGOS;

/** Recorta a los últimos N días. `ahora` es inyectable para poder testearlo. */
export function filtrarPorRango<T extends { date: Date }>(
  pesajes: readonly T[],
  rango: ClaveRango,
  ahora: Date = new Date(),
): T[] {
  const { dias } = RANGOS[rango];
  if (dias === null) return ordenar(pesajes);

  const desde = ahora.getTime() - dias * DIA_MS;
  return ordenar(pesajes).filter((p) => p.date.getTime() >= desde);
}
