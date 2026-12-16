import { describe, expect, it } from "vitest";
import { proxy } from "@/proxy";

// Simulacre minimal de NextRequest : le proxy ne lit que l URL et les cookies.
function requete(chemin: string, cookies: Record<string, string> = {}) {
  const url = new URL(`https://structura.test${chemin}`);
  return {
    nextUrl: url,
    url: url.toString(),
    cookies: {
      get: (nom: string) => (nom in cookies ? { name: nom, value: cookies[nom] } : undefined),
      getAll: () => Object.entries(cookies).map(([name, value]) => ({ name, value })),
    },
  } as unknown as Parameters<typeof proxy>[0];
}

describe("proxy d authentification", () => {
  it("redirige vers la connexion avec callbackUrl quand une route protegee est anonyme", () => {
    const reponse = proxy(requete("/gestion/planning"));

    expect(reponse.status).toBe(307);
    expect(reponse.headers.get("location")).toBe(
      "https://structura.test/compte/connexion?callbackUrl=%2Fgestion%2Fplanning"
    );
  });

  it("protège une route contenant un point sans la prendre pour un fichier statique", () => {
    const reponse = proxy(requete("/compte/documents.2026"));

    expect(reponse.status).toBe(307);
    expect(reponse.headers.get("location")).toBe(
      "https://structura.test/compte/connexion?callbackUrl=%2Fcompte%2Fdocuments.2026"
    );
  });

  it("laisse passer une session Supabase presente sur route protegee", () => {
    const reponse = proxy(requete("/admin", { "sb-structura-auth-token": "jeton" }));

    expect(reponse.status).toBe(200);
  });

  it("accepte les fragments de session Supabase", () => {
    const reponse = proxy(
      requete("/compte", {
        "sb-structura-auth-token.0": "premier",
        "sb-structura-auth-token.1": "second",
      })
    );

    expect(reponse.status).toBe(200);
  });

  it("laisse le tunnel de devis ouvert aux visiteurs", () => {
    const reponse = proxy(requete("/devis?plan=ST-VILLA-R1-PAD"));

    expect(reponse.status).toBe(200);
    expect(reponse.headers.get("location")).toBeNull();
  });

  it("laisse la page de connexion accessible sans session", () => {
    const reponse = proxy(requete("/compte/connexion"));

    expect(reponse.status).toBe(200);
    expect(reponse.headers.get("location")).toBeNull();
  });

  it("renvoie une session connectee vers son espace depuis une page d authentification", () => {
    const reponse = proxy(requete("/compte/connexion", { "sb-structura-auth-token": "jeton" }));

    expect(reponse.headers.get("location")).toBe("https://structura.test/compte");
  });

  it("ne confond pas un prefixe de chemin avec une zone protegee", () => {
    const reponse = proxy(requete("/compteur"));

    expect(reponse.status).toBe(200);
    expect(reponse.headers.get("location")).toBeNull();
  });

  it("ne protege jamais les routes API ni les fichiers statiques", () => {
    expect(proxy(requete("/api/sante")).status).toBe(200);
    expect(proxy(requete("/_next/static/app.js")).status).toBe(200);
  });

  it("porte les en-tetes de securite sur toute reponse", () => {
    const reponse = proxy(requete("/portfolio"));

    expect(reponse.headers.get("x-frame-options")).toBe("DENY");
    expect(reponse.headers.get("x-content-type-options")).toBe("nosniff");
    expect(reponse.headers.get("referrer-policy")).toBe("strict-origin-when-cross-origin");
    expect(reponse.headers.get("permissions-policy")).toBe(
      "camera=(), microphone=(), geolocation=()"
    );
  });
});
