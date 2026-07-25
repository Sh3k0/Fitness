import { notFound, redirect } from "next/navigation";

import { userIdDeSesion } from "@/lib/api";
import { buscarPesaje } from "@/lib/weighins-db";

import { BorrarPesaje } from "../../borrar-boton";
import { WeighInForm, type ValoresPesaje } from "../../weighin-form";

export default async function EditarPesajePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const userId = await userIdDeSesion();
  if (!userId) redirect("/login");

  const { id } = await params;
  const pesaje = await buscarPesaje(userId, id);
  if (!pesaje) notFound();

  const valores: ValoresPesaje = {
    ...pesaje,
    // El <input type="date"> quiere "yyyy-mm-dd". Se guardó a mediodía UTC, así
    // que recortar el ISO devuelve el día correcto sin líos de huso.
    date: pesaje.date.toISOString().slice(0, 10),
  };

  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight">Editar pesaje</h1>
      <WeighInForm valores={valores} />

      <div className="mt-10">
        <BorrarPesaje id={pesaje.id} />
      </div>
    </>
  );
}
