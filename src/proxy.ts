import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Zones reservees : le tunnel de devis reste public, c est la porte
// d entree commerciale — le bloquer derriere un compte tuerait la conversion.
const protectedRoutes = {
  client: ["/compte"],
  gestion: ["/gestion"],
  admin: ["/admin"],
};

const authRoutes = ["/compte/connexion", "/compte/inscription"];

// Cookies Supabase Auth, y compris les fragments de session volumineux.
const SESSION_COOKIE = /^(structura-session|sb-.+-auth-token(?:\.\d+)?)$/;

/**
 * Presence de session pour le routage ergonomique uniquement. La signature et
 * les autorisations sont toujours verifiees par le backend a chaque appel.
 */
function aUneSession(request: NextRequest): boolean {
  return request.cookies
    .getAll()
    .some((cookie) => SESSION_COOKIE.test(cookie.name) && cookie.value.length > 0);
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const response = NextResponse.next();

  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");

  if (
    pathname.startsWith("/api") ||
    pathname.startsWith("/_next") ||
    pathname.startsWith("/favicon")
  ) {
    return response;
  }

  const session = aUneSession(request);
  const isProtected = Object.values(protectedRoutes)
    .flat()
    .some((route) => pathname === route || pathname.startsWith(route + "/"));
  const isAuthRoute = authRoutes.some(
    (route) => pathname === route || pathname.startsWith(route + "/")
  );

  if (isAuthRoute && session) {
    return NextResponse.redirect(new URL("/compte", request.url));
  }

  if (isProtected && !isAuthRoute && !session) {
    const url = new URL("/compte/connexion", request.url);
    url.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(url);
  }

  return response;
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|og).*)"],
};
