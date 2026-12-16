/**
 * Session native côté interface.
 *
 * Les jetons vivent en mémoire Rust et dans le trousseau du système : ce
 * module ne connaît que l'état publié et les commandes d'authentification.
 * Aucun jeton n'est écrit dans `localStorage`, un cookie ou un fichier.
 */

import { CODE_ERREUR, estErreurCommande, type ErreurCommande } from "./pont";

export type EtatConnexion = "INCONNU" | "CONNECTE" | "MFA_REQUISE" | "DECONNECTE";

/** Réponse de connexion : un état et, en cas de MFA, le facteur concerné. */
export interface ResultatConnexion {
  etat: EtatConnexion;
  utilisateurId: string | null;
  facteurId: string | null;
}

export interface StatutAuth {
  etat: EtatConnexion;
}

export interface IdentifiantsSaisis {
  email: string;
  motDePasse: string;
}

type InvocationBrute = (commande: string, arguments_?: unknown) => Promise<unknown>;

/** Trousseau ou système absents : la session ne peut pas être sécurisée. */
export class ShellIndisponible extends Error implements ErreurCommande {
  readonly code: string;

  constructor() {
    super("L'application de bureau n'est pas disponible.");
    this.name = "ShellIndisponible";
    this.code = CODE_ERREUR.TAURI_INDISPONIBLE;
  }
}

function invoquer(): InvocationBrute | null {
  const global = globalThis as { __TAURI_INTERNALS__?: { invoke?: unknown } };
  const invocation = global.__TAURI_INTERNALS__?.invoke;
  return typeof invocation === "function" ? (invocation as InvocationBrute) : null;
}

/**
 * Appelle une commande d'authentification en normalisant toute erreur en
 * `ErreurCommande` : l'écran n'interprète jamais une exception brute.
 */
async function appeler<T>(commande: string, arguments_?: unknown): Promise<T> {
  const invocation = invoquer();
  if (invocation === null) {
    throw new ShellIndisponible();
  }

  try {
    return (await invocation(commande, arguments_)) as T;
  } catch (cause) {
    if (estErreurCommande(cause)) {
      throw { code: cause.code, message: cause.message } satisfies ErreurCommande;
    }
    console.error("Commande d'authentification en échec", cause);
    throw {
      code: CODE_ERREUR.ERREUR_TECHNIQUE,
      message: "Une erreur technique est survenue. Réessayez.",
    } satisfies ErreurCommande;
  }
}

/**
 * Connexion par mot de passe. Le Rust décide seul si la seconde étape est
 * nécessaire : l'interface ne devine jamais un enrôlement.
 */
export function connecter(identifiants: IdentifiantsSaisis): Promise<ResultatConnexion> {
  return appeler<ResultatConnexion>("auth_login", {
    identifiants: {
      email: identifiants.email,
      motDePasse: identifiants.motDePasse,
    },
  });
}

/** Vérification TOTP : six chiffres, validés aussi côté Rust. */
export function verifierMfa(code: string): Promise<ResultatConnexion> {
  return appeler<ResultatConnexion>("auth_verifier_mfa", { code });
}

/** Abandon de la seconde étape : le challenge est détruit. */
export function annulerMfa(): Promise<void> {
  return appeler<void>("auth_annuler_mfa");
}

/** Restauration au démarrage à partir du trousseau système. */
export function restaurerSession(): Promise<StatutAuth> {
  return appeler<StatutAuth>("auth_bootstrap");
}

/** Présence d'une session persistée, sans toucher au réseau. */
export function statutSession(): Promise<StatutAuth> {
  return appeler<StatutAuth>("auth_statut");
}

/** Révocation distante puis effacement local, même hors ligne. */
export function deconnecter(): Promise<void> {
  return appeler<void>("auth_deconnexion");
}
