/**
 * Estado vacío. CLAUDE.md §3 y la Fase 8 del ROADMAP piden que un hueco sin
 * datos explique qué irá ahí, en vez de dejar la pantalla en blanco.
 */
export function EmptyState({
  title,
  body,
  pending,
}: {
  title: string;
  body: string;
  pending?: string;
}) {
  return (
    <div className="mt-6 rounded-card bg-surface p-6">
      <h2 className="text-lg font-medium">{title}</h2>
      <p className="mt-2 text-muted">{body}</p>
      {pending ? <p className="mt-4 text-sm text-muted">{pending}</p> : null}
    </div>
  );
}
