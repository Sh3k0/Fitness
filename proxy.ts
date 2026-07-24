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
  // Todo salvo las rutas de auth, los estáticos y los iconos.
  matcher: ["/((?!api/auth|_next/static|_next/image|favicon.ico|manifest).*)"],
};
