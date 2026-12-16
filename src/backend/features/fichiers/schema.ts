/**
 * Bornes et reconnaissance de type pour les pièces jointes d'un devis.
 *
 * Le type déclaré par le navigateur (`Content-Type` du fragment multipart ou
 * extension du nom) est une donnée du client : elle ne vaut rien. Seuls les
 * octets magiques font foi — un PDF renommé `.exe` reste un PDF, un script
 * renommé `.pdf` est refusé.
 */

/** Liste blanche : plans et visuels, rien d'exécutable. */
export const MIMES_AUTORISES = [
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/webp",
] as const;

export type MimeAutorise = (typeof MIMES_AUTORISES)[number];

/** Extension canonique par MIME — jamais déduite du nom fourni. */
const EXTENSIONS: Record<MimeAutorise, string> = {
  "application/pdf": "pdf",
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
};

export function extensionAutorisee(mime: MimeAutorise): string {
  return EXTENSIONS[mime];
}

/** Reconnaît le type par les premiers octets. Retourne null si inconnu. */
export function detecterMime(octets: Uint8Array): MimeAutorise | null {
  if (octets.length < 4) {
    return null;
  }

  // %PDF-
  if (octets[0] === 0x25 && octets[1] === 0x50 && octets[2] === 0x44 && octets[3] === 0x46) {
    return "application/pdf";
  }
  // \x89PNG
  if (octets[0] === 0x89 && octets[1] === 0x50 && octets[2] === 0x4e && octets[3] === 0x47) {
    return "image/png";
  }
  // \xFF\xD8\xFF
  if (octets[0] === 0xff && octets[1] === 0xd8 && octets[2] === 0xff) {
    return "image/jpeg";
  }
  // RIFF....WEBP
  if (
    octets.length >= 12 &&
    octets[0] === 0x52 &&
    octets[1] === 0x49 &&
    octets[2] === 0x46 &&
    octets[3] === 0x46 &&
    octets[8] === 0x57 &&
    octets[9] === 0x45 &&
    octets[10] === 0x42 &&
    octets[11] === 0x50
  ) {
    return "image/webp";
  }
  return null;
}

const NOM_MAX = 120;
const CARACTERES_INTERDITS = /[\u0000-\u001f\u007f]/g;

/**
 * Le nom original sert uniquement d'affichage : on en retire tout chemin
 * (`../`, `C:\`), tout caractère de contrôle, et on borne la longueur. Il
 * n'est JAMAIS utilisé pour construire un chemin de stockage — le fichier vit
 * sous un UUID.
 */
export function assainirNomAffichage(nom: string): string {
  const sansChemin = nom.split(/[\\/]/).pop() ?? "";
  const propre = sansChemin.replace(CARACTERES_INTERDITS, "").trim();
  if (propre.length === 0) {
    return "fichier";
  }
  return propre.length > NOM_MAX ? propre.slice(0, NOM_MAX) : propre;
}
