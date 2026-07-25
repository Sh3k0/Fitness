import Link from "next/link";

/**
 * Estado vacío. CLAUDE.md §3 y la Fase 8 del ROADMAP piden que un hueco sin
 * datos explique qué irá ahí, en vez de dejar la pantalla en blanco.
 */
export function EmptyState({
  title,
  body,
  pending,
  accion,
}: {
  title: string;
  body: string;
  /** Para lo que aún no está construido: "Llega en la Fase 3". */
  pending?: string;
  /** Cuando el usuario sí puede hacer algo ya, invítale a hacerlo. */
  accion?: { href: string; label: string };
}) {
  return (
    <div className="mt-6 rounded-card bg-surface p-6">
      <h2 className="text-lg font-medium">{title}</h2>
      <p className="mt-2 text-muted">{body}</p>
      {pending ? <p className="mt-4 text-sm text-muted">{pending}</p> : null}
      {accion ? (
        <Link
          href={accion.href}
          className="mt-6 flex min-h-12 items-center justify-center rounded-card bg-foreground px-5 font-medium text-background"
        >
          {accion.label}
        </Link>
      ) : null}
    </div>
  );
}
