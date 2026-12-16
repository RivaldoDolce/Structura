import type { NextConfig } from "next";

/**
 * Origine Supabase pour la CSP : seule la valeur configuree est autorisee.
 * Une valeur absente ou invalide est ignoree ici et refusee au demarrage par
 * la validation d environnement du backend.
 */
function origineSupabase(): string | null {
  const valeur = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!valeur) {
    return null;
  }
  try {
    return new URL(valeur).origin;
  } catch {
    return null;
  }
}

const supabase = origineSupabase();

const nextConfig: NextConfig = {
  // Ne pas divulguer la pile technique dans chaque reponse HTTP.
  poweredByHeader: false,
  images: {
    // Aucune image distante n'est servie aujourd'hui : n'autoriser que les
    // fichiers locaux évite d'ouvrir un proxy d'images vers un hôte tiers.
    formats: ["image/avif", "image/webp"],
  },
  headers: async () => [
    {
      source: "/(.*)",
      headers: [
        { key: "X-Frame-Options", value: "DENY" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ...(process.env.NODE_ENV === "production"
          ? [
              {
                key: "Strict-Transport-Security",
                value: "max-age=63072000; includeSubDomains",
              },
            ]
          : []),
        {
          key: "Permissions-Policy",
          value: "camera=(), microphone=(), geolocation=()",
        },
        {
          key: "Content-Security-Policy",
          // Aucun script tiers n'est nécessaire. Une intégration de paiement
          // future devra ajouter explicitement ses origines, jamais un joker.
          value: [
            "default-src 'self'",
            `script-src 'self' 'unsafe-inline'${
              process.env.NODE_ENV === "production" ? "" : " 'unsafe-eval'"
            }`,
            "style-src 'self' 'unsafe-inline'",
            "img-src 'self' blob: data:",
            "font-src 'self'",
            `connect-src 'self'${supabase ? " " + supabase : ""}`,
            "frame-src 'none'",
            "object-src 'none'",
            "base-uri 'self'",
            "form-action 'self'",
            "frame-ancestors 'none'",
            ...(process.env.NODE_ENV === "production" ? ["upgrade-insecure-requests"] : []),
          ].join("; "),
        },
      ],
    },
  ],
};

export default nextConfig;
