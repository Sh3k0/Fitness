"use client";

import { format } from "date-fns";
import { es } from "date-fns/locale";
import { useState, useSyncExternalStore } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import {
  filtrarPorRango,
  movingAverage,
  RANGOS,
  type ClaveRango,
} from "@/lib/weighins";

import { METRICAS, type MetricaNombre } from "../campos";

/**
 * Un pesaje serializado desde el servidor. Se enumeran las métricas en vez de
 * usar un índice genérico: así indexar por `campo.nombre` es type-safe y un
 * campo mal escrito lo caza el compilador.
 */
export type PesajeGrafica = {
  date: string;
  weightKg: number;
} & Record<Exclude<MetricaNombre, "weightKg">, number | null>;

type PesajeConFecha = Omit<PesajeGrafica, "date"> & { date: Date };

const CONSULTA_MOVIMIENTO = "(prefers-reduced-motion: reduce)";

/**
 * CLAUDE.md §3: si el sistema pide menos movimiento, se le hace caso.
 *
 * Va con useSyncExternalStore y no con useState + useEffect porque esto es
 * exactamente eso: una suscripción a un dato que vive fuera de React.
 */
function useMenosMovimiento() {
  return useSyncExternalStore(
    (alCambiar) => {
      const mq = window.matchMedia(CONSULTA_MOVIMIENTO);
      mq.addEventListener("change", alCambiar);
      return () => mq.removeEventListener("change", alCambiar);
    },
    () => window.matchMedia(CONSULTA_MOVIMIENTO).matches,
    // En el servidor no hay matchMedia. Se asume que sí hay animación y, si el
    // sistema dice lo contrario, se corrige al hidratar.
    () => false,
  );
}

const numero = (v: number, decimales = 1) =>
  v.toFixed(decimales).replace(".", ",");

export function Grafica({ pesajes }: { pesajes: PesajeGrafica[] }) {
  const [metrica, setMetrica] = useState<MetricaNombre>(METRICAS[0].nombre);
  const [rango, setRango] = useState<ClaveRango>("3m");
  const sinAnimacion = useMenosMovimiento();

  const campo = METRICAS.find((m) => m.nombre === metrica) ?? METRICAS[0];
  const esPeso = campo.nombre === "weightKg";

  // Las fechas llegan como string al cruzar la frontera servidor/cliente.
  const conFechas: PesajeConFecha[] = pesajes.map((p) => ({
    ...p,
    date: new Date(p.date),
  }));
  const enRango = filtrarPorRango(conFechas, rango);

  // La media móvil solo tiene sentido sobre el peso: es la métrica ruidosa que
  // el usuario quiere ver suavizada.
  const conMedia = esPeso ? movingAverage(enRango) : null;

  const datos = enRango
    .map((pesaje, i) => {
      const valor = pesaje[campo.nombre];
      return {
        fecha: pesaje.date.getTime(),
        valor: typeof valor === "number" ? valor : null,
        media: conMedia ? conMedia[i].media : null,
      };
    })
    // Una métrica que la báscula no dio queda fuera; si no, la línea se corta
    // en cada hueco sin explicación.
    .filter((d) => d.valor !== null);

  return (
    <div className="mt-6 flex flex-col gap-5">
      <label className="flex flex-col gap-2">
        <span className="text-sm text-muted">Métrica</span>
        <select
          value={metrica}
          onChange={(e) => setMetrica(e.target.value as MetricaNombre)}
          className="min-h-12 rounded-card border border-hairline bg-surface px-4"
        >
          {METRICAS.map((m) => (
            <option key={m.nombre} value={m.nombre}>
              {m.etiqueta}
              {m.unidad ? ` (${m.unidad})` : ""}
            </option>
          ))}
        </select>
      </label>

      <div
        role="group"
        aria-label="Rango de fechas"
        className="flex gap-1 rounded-card bg-surface p-1"
      >
        {(Object.keys(RANGOS) as ClaveRango[]).map((clave) => (
          <button
            key={clave}
            type="button"
            onClick={() => setRango(clave)}
            aria-pressed={rango === clave}
            className={`min-h-11 flex-1 rounded-[16px] text-sm transition-colors ${
              rango === clave
                ? "bg-background font-medium text-foreground"
                : "text-muted"
            }`}
          >
            {RANGOS[clave].etiqueta}
          </button>
        ))}
      </div>

      {datos.length === 0 ? (
        <div className="rounded-card bg-surface p-6">
          <p className="text-muted">
            No hay datos de {campo.etiqueta.toLowerCase()} en este rango.
          </p>
        </div>
      ) : (
        <>
          <div className="h-72 w-full rounded-card bg-surface p-4 pr-5">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={datos} margin={{ top: 8, right: 4, bottom: 0, left: -12 }}>
                <CartesianGrid stroke="var(--hairline)" vertical={false} />
                <XAxis
                  dataKey="fecha"
                  type="number"
                  scale="time"
                  domain={["dataMin", "dataMax"]}
                  tickFormatter={(t) => format(new Date(t), "d MMM", { locale: es })}
                  tick={{ fill: "var(--muted)", fontSize: 12 }}
                  stroke="var(--hairline)"
                  minTickGap={24}
                />
                <YAxis
                  domain={["auto", "auto"]}
                  tickFormatter={(v) => numero(v)}
                  tick={{ fill: "var(--muted)", fontSize: 12 }}
                  stroke="var(--hairline)"
                  width={48}
                />
                <Tooltip
                  labelFormatter={(t) =>
                    format(new Date(Number(t)), "d 'de' LLLL", { locale: es })
                  }
                  formatter={(valor, nombre) => [
                    typeof valor === "number" ? numero(valor) : "—",
                    nombre === "media" ? "Media 7 días" : campo.etiqueta,
                  ]}
                  contentStyle={{
                    background: "var(--surface)",
                    border: "1px solid var(--hairline)",
                    borderRadius: 12,
                    color: "var(--foreground)",
                  }}
                />
                {esPeso ? (
                  // connectNulls={false}: donde no hay media suficiente, hueco.
                  // Unir los extremos dibujaría una tendencia inventada.
                  //
                  // Con punto visible, y no `dot={false}`: cuando la media solo
                  // existe en un pesaje suelto, una línea de un punto no pinta
                  // nada y el usuario ve la leyenda hablando de una línea que
                  // no está.
                  <Line
                    dataKey="media"
                    stroke="var(--color-progress)"
                    strokeWidth={2}
                    dot={{ r: 2.5, fill: "var(--color-progress)", strokeWidth: 0 }}
                    connectNulls={false}
                    isAnimationActive={!sinAnimacion}
                  />
                ) : null}
                <Line
                  dataKey="valor"
                  stroke="var(--foreground)"
                  strokeWidth={1.5}
                  dot={{ r: 2.5, fill: "var(--foreground)" }}
                  isAnimationActive={!sinAnimacion}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {esPeso ? (
            <p className="text-sm text-muted">
              {datos.some((d) => d.media !== null)
                ? "En verde, la media de 7 días. Se interrumpe cuando en esa ventana solo hay un pesaje: con un único dato no hay media que valga."
                : "Todavía no hay dos pesajes en menos de 7 días, así que no se puede calcular la media móvil."}
            </p>
          ) : null}
        </>
      )}
    </div>
  );
}
