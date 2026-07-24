import { redirect } from "next/navigation";

import { auth } from "@/auth";

import { BottomNav } from "./nav";

/**
 * Layout de las pantallas autenticadas. `proxy.ts` ya filtra la navegación,
 * pero la sesión se vuelve a comprobar aquí: la comprobación del proxy es
 * optimista y no basta como autorización (CLAUDE.md §8).
 */
export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  if (!session?.user) redirect("/login");

  return (
    <>
      {/* pb-24 deja hueco para la barra fija: sin esto, el último elemento de
          cada pantalla queda debajo de la navegación. */}
      <main className="mx-auto w-full max-w-lg flex-1 px-5 pt-8 pb-24">
        {children}
      </main>
      <BottomNav />
    </>
  );
}
