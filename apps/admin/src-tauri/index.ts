/**
 * Surface TypeScript de l'intégration native du back-office.
 *
 * Le front n'importe jamais `@tauri-apps/api` : `pont.ts` réserve les appels
 * d'API à la passerelle Rust, `session.ts` porte le cycle de connexion. Hors
 * shell, les deux modules refusent explicitement au lieu de dégrader.
 */

export {
  CODE_ERREUR,
  TauriIndisponible,
  estDisponible,
  estErreurCommande,
  executerAdmin,
  type CodeErreur,
  type ErreurCommande,
  type MethodeApi,
  type OptionsAppel,
  type ReponseApi,
} from "./pont";

export {
  ShellIndisponible,
  annulerMfa,
  connecter,
  deconnecter,
  restaurerSession,
  statutSession,
  verifierMfa,
  type EtatConnexion,
  type IdentifiantsSaisis,
  type ResultatConnexion,
  type StatutAuth,
} from "./session";
