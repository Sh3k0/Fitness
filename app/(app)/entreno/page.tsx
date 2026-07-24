import { EmptyState } from "@/app/components/empty-state";

export default function EntrenoPage() {
  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight">Entreno</h1>
      <EmptyState
        title="Todavía no hay rutina"
        body="Aquí verás qué día te toca, y podrás registrar cada serie mientras entrenas."
        pending="La importación del Excel llega en la Fase 3."
      />
    </>
  );
}
