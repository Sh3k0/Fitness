import Link from "next/link";
import { redirect } from "next/navigation";

import { EmptyState } from "@/app/components/empty-state";
import { userIdDeSesion } from "@/lib/api";
import { listarPesajes } from "@/lib/weighins-db";

import { Grafica, type PesajeGrafica } from "./grafica";

export default async function EvolucionPage() {
  const userId = await userIdDeSesion();
  if (!userId) redirect("/login");

  const pesajes = await listarPesajes(userId);

  return (
    <>
      <div className="flex items-baseline justify-between">
        <h1 className="text-3xl font-semibold tracking-tight">Evolución</h1>
        <Link href="/peso" className="text-info">
          Histórico
        </Link>
      </div>

      {pesajes.length === 0 ? (
        <EmptyState
          title="Todavía no hay nada que dibujar"
          body="Con dos o tres pesajes la gráfica ya empieza a decir algo."
          accion={{ href: "/peso/nuevo", label: "Registrar un pesaje" }}
        />
      ) : (
        <Grafica
          pesajes={pesajes.map(
            (p): PesajeGrafica => ({
              date: p.date.toISOString(),
              weightKg: p.weightKg,
              bodyFatPct: p.bodyFatPct,
              muscleMassKg: p.muscleMassKg,
              boneMassKg: p.boneMassKg,
              waterPct: p.waterPct,
              visceralFat: p.visceralFat,
              bmr: p.bmr,
              bmi: p.bmi,
              proteinPct: p.proteinPct,
              metabolicAge: p.metabolicAge,
            }),
          )}
        />
      )}
    </>
  );
}
