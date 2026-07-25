import { NextResponse } from "next/server";

import { auth } from "@/auth";

// En Next 16 esto era `middleware.ts`. Se renombró a `proxy.ts` y su runtime es
// Node (no edge), lo que aquí viene bien: Prisma no funciona en edge.
//
// Comprobación optimista: filtra la navegación, pero no sustituye a validar la
// sesión en cada route handler y página. Eso se hace igualmente (CLAUDE.md §8).
export default auth((req) => {
  const isLoggedIn = Boolean(req.auth);
  const { pathname, search } = req.nextUrl;
  const isLoginPage = pathname === "/login";

  if (!isLoggedIn && !isLoginPage) {
    const url = new URL("/login", req.nextUrl);
    // Se recuerda a dónde iba, para devolverlo ahí tras entrar.
    if (pathname !== "/") url.searchParams.set("desde", pathname + search);
    return NextResponse.redirect(url);
  }

  if (isLoggedIn && isLoginPage) {
    return NextResponse.redirect(new URL("/peso", req.nextUrl));
  }

  return NextResponse.next();
});

export const config = {
  // Navegación de páginas, nada más.
  //
  // `/api` queda **fuera a propósito**. Redirigir una llamada de API al HTML de
  // login le devuelve un 200 con una página dentro, y quien la hizo cree que ha
  // ido bien. Cada route handler comprueba la sesión por su cuenta y responde
  // 401, que es lo que un cliente puede entender — y lo que necesitará la cola
  // offline de la §9 para saber que debe reintentar.
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|manifest).*)"],
};
