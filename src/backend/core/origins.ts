/**
 * Valide et normalise les origines supplementaires (back-office Tauri).
 * Une origine est un schema, un hote et un port optionnel : aucun chemin,
 * aucune requete et aucun identifiant ne sont acceptes.
 */
export function parseOriginesSupplementaires(valeur: string | undefined): string[] {
  if (!valeur) {
    return [];
  }
  return valeur
    .split(",")
    .map((origine) => origine.trim())
    .filter((origine) => origine.length > 0)
    .map((origine) => {
      try {
        const url = new URL(origine);
        if (url.username || url.password || url.search || url.hash) {
          throw new Error("origine invalide");
        }
        if (url.pathname !== "/" && url.pathname !== "") {
          throw new Error("origine invalide");
        }
        if (url.protocol === "tauri:") {
          return "tauri://" + url.host;
        }
        if (url.protocol === "http:") {
          const hote = url.hostname.replace(/^\[|\]$/g, "");
          const locale =
            hote === "localhost" ||
            hote === "127.0.0.1" ||
            hote === "::1" ||
            hote === "tauri.localhost";
          if (!locale) {
            throw new Error("origine HTTP non locale");
          }
          return url.origin;
        }
        if (url.protocol === "https:") {
          return url.origin;
        }
      } catch {
        // Message generique : ne jamais refleter la valeur configuree.
      }
      throw new Error("TAURI_ORIGINS contient une origine invalide.");
    });
}
