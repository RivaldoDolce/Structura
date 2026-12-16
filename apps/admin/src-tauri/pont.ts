/**
 * Pont typé entre l'interface et le shell Tauri.
 *
 * Le WebView ne parle jamais directement à l'API admin : il décrit une
 * opération, le Rust valide, ajoute le jeton et renvoie la réponse. Ce module
 * est la seule porte de sortie — aucun autre fichier du front n'importe
 * `@tauri-apps/api`. En navigateur, le pont refuse explicitement au lieu de
 * se rabattre sur un `fetch` non authentifié.
 */

/** Méthodes que la passerelle Rust accepte. */
export type MethodeApi = "GET" | "POST" | "PATCH" | "DELETE";

/** Codes d'erreur publiés par le shell, plus deux codes propres au pont. */
export const CODE_ERREUR = {
  REQUETE_INVALIDE: "REQUETE_INVALIDE",
  AUTHENTIFICATION_ECHOUEE: "AUTHENTIFICATION_ECHOUEE",
  MFA_REQUISE: "MFA_REQUISE",
  MFA_ECHOUEE: "MFA_ECHOUEE",
  MFA_TROP_DE_TENTATIVES: "MFA_TROP_DE_TENTATIVES",
  SESSION_EXPIREE: "SESSION_EXPIREE",
  RESEAU_INDISPONIBLE: "RESEAU_INDISPONIBLE",
  DELAI_DEPASSE: "DELAI_DEPASSE",
  REPONSE_INVALIDE: "REPONSE_INVALIDE",
  REPONSE_TROP_VOLUMINEUSE: "REPONSE_TROP_VOLUMINEUSE",
  STOCKAGE_INDISPONIBLE: "STOCKAGE_INDISPONIBLE",
  SERVICE_INDISPONIBLE: "SERVICE_INDISPONIBLE",
  TROP_DE_TENTATIVES: "TROP_DE_TENTATIVES",
  CONFIGURATION_INVALIDE: "CONFIGURATION_INVALIDE",
  OPERATION_REFUSEE: "OPERATION_REFUSEE",
  /** Le code tourne dans un navigateur : aucune commande native disponible. */
  TAURI_INDISPONIBLE: "TAURI_INDISPONIBLE",
  /** Panne imprévisible côté pont : le détail technique reste dans la console. */
  ERREUR_TECHNIQUE: "ERREUR_TECHNIQUE",
} as const;

export type CodeErreur = (typeof CODE_ERREUR)[keyof typeof CODE_ERREUR];

/** Erreur publiée par Rust : un code stable et une phrase destinée à l'écran. */
export interface ErreurCommande {
  code: string;
  message: string;
}

/** Réponse de `admin_executer` : le statut et le JSON de l'API. */
export interface ReponseApi {
  statut: number;
  corps: unknown;
  identifiantRequete: string | null;
}

export interface OptionsAppel {
  corps?: unknown;
  cleIdempotence?: string;
  delaiMs?: number;
}

interface DemandeRust {
  methode: MethodeApi;
  chemin: string;
  corps: string | null;
  cleIdempotence: string | null;
  delaiMs: number | null;
}

type InvocationBrute = (commande: string, arguments_: unknown) => Promise<unknown>;

/** Le shell n'est pas présent : le pont refuse toute opération. */
export class TauriIndisponible extends Error implements ErreurCommande {
  readonly code: string;

  constructor() {
    super("L'application de bureau n'est pas disponible.");
    this.name = "TauriIndisponible";
    this.code = CODE_ERREUR.TAURI_INDISPONIBLE;
  }
}

/**
 * Récupère la fonction d'invocation injectée par Tauri.
 *
 * Les versions récentes exposent `__TAURI_INTERNALS__` et non plus
 * `__TAURI__` : on vérifie le type de la fonction, jamais seulement la
 * présence de la propriété, pour qu'un objet incomplet échoue proprement.
 */
function invoquer(): InvocationBrute | null {
  const global = globalThis as { __TAURI_INTERNALS__?: { invoke?: unknown } };
  const invocation = global.__TAURI_INTERNALS__?.invoke;
  return typeof invocation === "function" ? (invocation as InvocationBrute) : null;
}

export function estDisponible(): boolean {
  return invoquer() !== null;
}

export function estErreurCommande(valeur: unknown): valeur is ErreurCommande {
  if (typeof valeur !== "object" || valeur === null) {
    return false;
  }
  const candidate = valeur as { code?: unknown; message?: unknown };
  return typeof candidate.code === "string" && typeof candidate.message === "string";
}

/** Sérialise le corps une seule fois, côté pont : Rust reçoit du texte. */
function serialiser(corps: unknown): string | null {
  if (corps === undefined) {
    return null;
  }
  return JSON.stringify(corps);
}

export async function executerAdmin(
  methode: MethodeApi,
  chemin: string,
  options: OptionsAppel = {},
): Promise<ReponseApi> {
  const invocation = invoquer();
  if (invocation === null) {
    throw new TauriIndisponible();
  }

  const demande: DemandeRust = {
    methode,
    chemin,
    corps: serialiser(options.corps),
    cleIdempotence: options.cleIdempotence ?? null,
    delaiMs: options.delaiMs ?? null,
  };

  let brut: unknown;
  try {
    brut = await invocation("admin_executer", { demande });
  } catch (cause) {
    if (estErreurCommande(cause)) {
      throw { code: cause.code, message: cause.message } satisfies ErreurCommande;
    }
    // Un détail de bibliothèque peut contenir une URL interne ou un jeton :
    // il reste dans la console, jamais dans l'écran.
    console.error("Commande native en échec", cause);
    throw {
      code: CODE_ERREUR.ERREUR_TECHNIQUE,
      message: "Une erreur technique est survenue. Réessayez.",
    } satisfies ErreurCommande;
  }

  if (!estReponseApi(brut)) {
    throw {
      code: CODE_ERREUR.REPONSE_INVALIDE,
      message: "Réponse native invalide.",
    } satisfies ErreurCommande;
  }
  return brut;
}

function estReponseApi(valeur: unknown): valeur is ReponseApi {
  if (typeof valeur !== "object" || valeur === null) {
    return false;
  }
  const candidate = valeur as { statut?: unknown; identifiantRequete?: unknown };
  const statut = candidate.statut;
  const identifiant = candidate.identifiantRequete;
  return (
    typeof statut === "number" &&
    Number.isInteger(statut) &&
    statut >= 100 &&
    statut <= 599 &&
    (identifiant === null || typeof identifiant === "string")
  );
}
