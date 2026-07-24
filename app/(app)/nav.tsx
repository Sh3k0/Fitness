"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/peso", label: "Peso" },
  { href: "/entreno", label: "Entreno" },
] as const;

/**
 * Navegación inferior, estilo iOS. Va abajo a propósito: la app se usa de pie y
 * con una mano en el gimnasio (CLAUDE.md §3), así que lo pulsable vive donde
 * llega el pulgar.
 */
export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Secciones"
      className="fixed inset-x-0 bottom-0 z-10 border-t border-hairline bg-surface/85 backdrop-blur-lg"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <ul className="mx-auto flex max-w-lg">
        {TABS.map((tab) => {
          const active = pathname === tab.href;
          return (
            <li key={tab.href} className="flex-1">
              <Link
                href={tab.href}
                aria-current={active ? "page" : undefined}
                // min-h-14: objetivo táctil holgado, muy por encima del mínimo.
                className={`flex min-h-14 items-center justify-center text-base font-medium transition-colors ${
                  active ? "text-foreground" : "text-muted"
                }`}
              >
                {tab.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
