const NOM_SESSION = "structura-session";
const MOTIF_SUPABASE = /^sb-.+-auth-token(?:\.(\d+))?$/;
const TAILLE_MAX_EN_TETE = 20_000;
const TAILLE_MAX_JETON = 4_096;

function nettoyer(valeur: string): string {
  const sansEspaces = valeur.trim();
  if (sansEspaces.startsWith('"') && sansEspaces.endsWith('"') && sansEspaces.length >= 2) {
    return sansEspaces.slice(1, -1);
  }
  return sansEspaces;
}

function jetonBrut(valeur: string): string | null {
  if (valeur.length < 10 || valeur.length > TAILLE_MAX_JETON) {
    return null;
  }
  return /^[A-Za-z0-9._~+/=-]+$/.test(valeur) ? valeur : null;
}

function decoderSession(valeur: string): string | null {
  const encodee = valeur.startsWith("base64-") ? valeur.slice("base64-".length) : valeur;
  try {
    const texte = Buffer.from(encodee, "base64url").toString("utf8");
    const donnees = JSON.parse(texte) as unknown;
    if (!donnees || typeof donnees !== "object") {
      return null;
    }
    const accessToken = (donnees as Record<string, unknown>).access_token;
    return typeof accessToken === "string" ? jetonBrut(accessToken) : null;
  } catch {
    return null;
  }
}

/**
 * Extrait le jeton d acces d un en-tete Cookie. Deux formats sont acceptes :
 * le cookie interne brut et le cookie Supabase SSR, eventuellement decoupe en
 * plusieurs morceaux. Le jeton reste ensuite verifie cryptographiquement.
 */
export function extractAccessToken(entete: string | null): string | null {
  if (!entete || entete.length > TAILLE_MAX_EN_TETE) {
    return null;
  }

  const cookies = new Map<string, string>();
  for (const morceau of entete.split(";")) {
    const separateur = morceau.indexOf("=");
    if (separateur === -1) {
      continue;
    }
    const nom = morceau.slice(0, separateur).trim();
    const valeur = nettoyer(morceau.slice(separateur + 1));
    if (nom && !cookies.has(nom)) {
      cookies.set(nom, valeur);
    }
  }

  const interne = cookies.get(NOM_SESSION);
  if (interne) {
    const jeton = jetonBrut(interne);
    if (jeton) {
      return jeton;
    }
  }

  const groupes = new Map<string, { exact: string | null; morceaux: Map<number, string> }>();
  for (const [nom, valeur] of cookies) {
    const correspondance = MOTIF_SUPABASE.exec(nom);
    if (!correspondance) {
      continue;
    }
    const base = nom.replace(/\.\d+$/, "");
    const groupe = groupes.get(base) ?? { exact: null, morceaux: new Map<number, string>() };
    if (correspondance[1] === undefined) {
      groupe.exact = valeur;
    } else {
      groupe.morceaux.set(Number(correspondance[1]), valeur);
    }
    groupes.set(base, groupe);
  }

  for (const groupe of groupes.values()) {
    const valeur =
      groupe.morceaux.size > 0
        ? [...groupe.morceaux.entries()]
            .sort((a, b) => a[0] - b[0])
            .map(([, morceau]) => morceau)
            .join("")
        : groupe.exact;
    if (!valeur) {
      continue;
    }
    const direct = valeur.split(".").length === 3 ? jetonBrut(valeur) : null;
    const jeton = direct ?? decoderSession(valeur);
    if (jeton) {
      return jeton;
    }
  }

  return null;
}
