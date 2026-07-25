import { format } from "date-fns";
import { es } from "date-fns/locale";
import Link from "next/link";
import { redirect } from "next/navigation";

import { EmptyState } from "@/app/components/empty-state";
import { userIdDeSesion } from "@/lib/api";
import { groupByMonth, withDeltas } from "@/lib/weighins";
import { listarPesajes } from "@/lib/weighins-db";

/** "+0,4" / "−0,3". El signo menos es el tipográfico, que no baila en ancho. */
function formatearDelta(delta: number) {
  const signo = delta > 0 ? "+" : delta < 0 ? "−" : "";
  return `${signo}${Math.abs(delta).toFixed(1).replace(".", ",")}`;
}

export default async function PesoPage() {
  const userId = await userIdDeSesion();
  if (!userId) redirect("/login");

  const pesajes = await listarPesajes(userId);

  if (pesajes.length === 0) {
    return (
      <>
        <h1 className="text-3xl font-semibold tracking-tight">Peso</h1>
        <EmptyState
          title="Todavía no hay pesajes"
          body="Anota lo que marque la báscula y aquí verás cómo evoluciona."
          accion={{ href: "/peso/nuevo", label: "Registrar el primero" }}
        />
      </>
    );
  }

  // withDeltas necesita el orden cronológico completo: la variación se calcula
  // contra el pesaje anterior, no contra el anterior de su mes.
  const conDeltas = withDeltas(pesajes);
  const meses = groupByMonth(conDeltas);

  return (
    <>
      <div className="flex items-baseline justify-between">
        <h1 className="text-3xl font-semibold tracking-tight">Peso</h1>
        <Link href="/peso/evolucion" className="text-info">
          Evolución
        </Link>
      </div>

      <div className="mt-6 flex flex-col gap-6">
        {meses.map((mes) => (
          <section key={mes.clave}>
            <h2 className="mb-2 text-sm text-muted first-letter:uppercase">
              {format(mes.mes, "LLLL yyyy", { locale: es })}
            </h2>
            <ul className="overflow-hidden rounded-card bg-surface">
              {mes.pesajes.map((pesaje) => (
                <li key={pesaje.id} className="border-b border-hairline last:border-b-0">
                  <Link
                    href={`/peso/${pesaje.id}/editar`}
                    className="flex min-h-14 items-center justify-between gap-4 px-4"
                  >
                    <span className="text-muted">
                      {format(pesaje.date, "d 'de' LLLL", { locale: es })}
                    </span>
                    <span className="flex items-baseline gap-3">
                      <span className="text-lg font-medium">
                        {pesaje.weightKg.toFixed(1).replace(".", ",")} kg
                      </span>
                      {/* El naranja está reservado a "toca subir de peso"
                          (§3), así que aquí solo verde o gris. */}
                      <span
                        className={`w-14 text-right text-sm ${
                          pesaje.delta !== null && pesaje.delta < 0
                            ? "text-progress"
                            : "text-muted"
                        }`}
                      >
                        {pesaje.delta === null ? "—" : formatearDelta(pesaje.delta)}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      {/* Hueco para el botón fijo de abajo. El pb-24 del layout cubre la barra
          de pestañas, pero no este botón, y sin esto el último pesaje de la
          lista queda medio tapado al llegar al final del scroll. */}
      <div aria-hidden className="h-16" />

      {/* Acción principal, fija en la mitad inferior y por encima de la barra
          de pestañas: se usa de pie y con una mano. */}
      <Link
        href="/peso/nuevo"
        className="fixed inset-x-0 bottom-14 z-20 mx-auto flex min-h-14 max-w-lg items-center justify-center rounded-card bg-foreground font-medium text-background"
        style={{ marginBottom: "calc(env(safe-area-inset-bottom) + 0.75rem)", width: "calc(100% - 2.5rem)" }}
      >
        Guardar pesaje
      </Link>
    </>
  );
}
