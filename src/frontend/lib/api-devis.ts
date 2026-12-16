import { LIMITES } from "@/shared/constants/limites";
import type { DemandeDevisPublique } from "@/shared/contracts/devis";

/**
 * Client du tunnel public de devis.
 *
 * Le serveur reste l'unique autorité de validation et d'attribution de la
 * référence. Ce module se limite à transporter la demande, à conserver la clé
 * d'idempotence et à traduire les échecs en messages sûrs pour l'interface.
 */
export type ResultatSoumissionDevis =
  { ok: true; reference: string } | { ok: false; message: string };

export interface OptionsSoumissionDevis {
  fetch?: typeof fetch;
  cleIdempotence?: string;
}

const MESSAGE_CONNEXION =
  "Impossible de joindre le service. Vérifiez votre connexion puis réessayez.";
const MESSAGE_LIMITE = "Trop de demandes envoyées. Patientez quelques minutes puis réessayez.";
const MESSAGE_VOLUME = "La demande est trop volumineuse. Raccourcissez votre message.";
const MESSAGE_INDISPONIBLE =
  "Le service est momentanément indisponible. Réessayez dans quelques minutes.";
const MESSAGE_INATTENDU = "La réponse du service est inattendue. Réessayez plus tard.";
const MESSAGE_VALIDATION = "Certaines informations sont invalides. Vérifiez votre saisie.";

const REFERENCE_SERVEUR = /^DV-[0-9]{6}-[A-Z2-9]{8}$/;
const CARACTERES_CONTROLE = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/;

export interface PieceDeposee {
  id: string;
  nom: string;
  taille: number;
}

export type ResultatDepotPiece = { ok: true; piece: PieceDeposee } | { ok: false; message: string };

const UUID_SERVEUR = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Contrôles d'ergonomie côté navigateur : le serveur reste l'autorité. */
export function pieceRecevable(fichier: File): string | null {
  if (fichier.size === 0) return "Le fichier est vide.";
  if (fichier.size > LIMITES.devis.taillePieceMax) return "La pièce dépasse 10 Mo.";
  if (!(LIMITES.devis.mimesPieces as readonly string[]).includes(fichier.type)) {
    return "Format non accepté. Seuls PDF, PNG, JPEG et WEBP sont autorisés.";
  }
  return null;
}

/**
 * Dépose une pièce : le corps de la requête est le fichier lui-même, le nom
 * ne sert qu'à l'affichage. L'identifiant retourné est fourni par le serveur ;
 * la pièce ne devient effective qu'une fois rattachée à un devis soumis.
 */
export async function deposerPiece(
  fichier: File,
  options: { fetch?: typeof fetch } = {}
): Promise<ResultatDepotPiece> {
  const refusLocal = pieceRecevable(fichier);
  if (refusLocal) return { ok: false, message: refusLocal };

  const fetchImpl = options.fetch ?? fetch;
  const chemin = "/api/devis/fichiers?nom=" + encodeURIComponent(fichier.name.slice(0, 120));

  let reponse: Response;
  try {
    reponse = await fetchImpl(chemin, {
      method: "POST",
      credentials: "same-origin",
      cache: "no-store",
      headers: { "Content-Type": fichier.type },
      body: fichier,
    });
  } catch {
    return { ok: false, message: MESSAGE_CONNEXION };
  }

  let corps: unknown = null;
  try {
    corps = await reponse.json();
  } catch {
    // Réponse non JSON (passerelle) : traitée comme inattendue.
  }

  if (!reponse.ok) {
    return { ok: false, message: messageErreur(reponse.status, corps) };
  }

  if (
    !estObjet(corps) ||
    corps.ok !== true ||
    !estObjet(corps.data) ||
    !estObjet(corps.data.piece)
  ) {
    return { ok: false, message: MESSAGE_INATTENDU };
  }
  const piece = corps.data.piece;
  if (
    typeof piece.id !== "string" ||
    !UUID_SERVEUR.test(piece.id) ||
    typeof piece.nom !== "string" ||
    piece.nom.length > 200 ||
    typeof piece.taille !== "number"
  ) {
    return { ok: false, message: MESSAGE_INATTENDU };
  }

  return { ok: true, piece: { id: piece.id, nom: piece.nom, taille: piece.taille } };
}

/**
 * Clé opaque par soumission. Le navigateur ne doit jamais la déduire de
 * données personnelles : elle sert uniquement à reconnaître un rejeu réseau.
 */
export function creerCleIdempotence(): string {
  return crypto.randomUUID();
}

function estObjet(valeur: unknown): valeur is Record<string, unknown> {
  return typeof valeur === "object" && valeur !== null && !Array.isArray(valeur);
}

function messageServeur(corps: unknown): string | null {
  if (!estObjet(corps) || !estObjet(corps.error)) return null;
  const message = corps.error.message;
  if (typeof message !== "string") return null;
  const propre = message.trim();
  if (!propre || propre.length > 300 || CARACTERES_CONTROLE.test(propre)) return null;
  return propre;
}

function messageErreur(status: number, corps: unknown): string {
  if (status === 429) return MESSAGE_LIMITE;
  if (status === 413) return MESSAGE_VOLUME;
  if (status >= 500) return MESSAGE_INDISPONIBLE;
  if (status === 400 || status === 422) return messageServeur(corps) ?? MESSAGE_VALIDATION;
  return MESSAGE_INATTENDU;
}

function lireReference(corps: unknown): string | null {
  if (!estObjet(corps) || corps.ok !== true || !estObjet(corps.data)) return null;
  const reference = corps.data.reference;
  if (typeof reference !== "string" || !REFERENCE_SERVEUR.test(reference)) return null;
  return reference;
}

export async function soumettreDevis(
  demande: DemandeDevisPublique,
  options: OptionsSoumissionDevis = {}
): Promise<ResultatSoumissionDevis> {
  const fetchImpl = options.fetch ?? fetch;
  const cleIdempotence = options.cleIdempotence ?? creerCleIdempotence();

  let reponse: Response;
  try {
    reponse = await fetchImpl("/api/public/devis", {
      method: "POST",
      credentials: "same-origin",
      cache: "no-store",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        "Idempotency-Key": cleIdempotence,
      },
      body: JSON.stringify(demande),
    });
  } catch {
    return { ok: false, message: MESSAGE_CONNEXION };
  }

  let corps: unknown = null;
  try {
    corps = await reponse.json();
  } catch {
    // Une passerelle peut renvoyer du HTML : on ne l'affiche jamais.
  }

  if (!reponse.ok) {
    return { ok: false, message: messageErreur(reponse.status, corps) };
  }

  const reference = lireReference(corps);
  if (!reference) return { ok: false, message: MESSAGE_INATTENDU };

  return { ok: true, reference };
}
