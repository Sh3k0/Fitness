import { EmptyState } from "@/app/components/empty-state";

export default function PesoPage() {
  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight">Peso</h1>
      <EmptyState
        title="Todavía no hay pesajes"
        body="Aquí irán los datos que anotes de la báscula y su evolución en el tiempo."
        pending="Llega en la Fase 1."
      />
    </>
  );
}
