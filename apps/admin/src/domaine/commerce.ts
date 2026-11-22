import { normaliserComparaison } from "./texte";

import type {
  Commande,
  FiltresCommandes,
  FiltresPaiements,
  LigneAuditCommerce,
  Paiement,
} from "@/schemas/commerce";

/**
 * Règles métier des commandes et des paiements (cahier §26).
 *
 * Le back-office ne fabrique jamais la vérité financière : une commande naît
 * du tunnel public, un paiement naît d'un retour CinetPay. Ici vivent seulement
 * les transitions que l'administration peut déclencher, les invariants qui
 * relient montants et statuts, et la forme de la trace d'audit. Ces règles sont
 * pures pour que l'écran, le dépôt mock et le futur service les partagent.
 */

/* ------------------------------------------------------------------ */
/* Limites                                                            */
/* ------------------------------------------------------------------ */

export const LONGUEUR_REFERENCE_COMMERCE_MIN = 2;
export const LONGUEUR_REFERENCE_COMMERCE_MAX = 40;
export const LONGUEUR_CLIENT_COMMERCE_MAX = 120;
export const LONGUEUR_EMAIL_COMMERCE_MAX = 120;
export const LONGUEUR_ARTICLE_COMMERCE_MAX = 120;
export const LONGUEUR_FACTURE_COMMERCE_MAX = 60;
export const LONGUEUR_URL_COMMERCE_MAX = 500;
export const LONGUEUR_NOTES_COMMERCE_MAX = 2_000;
export const LONGUEUR_MOTIF_COMMERCE_MIN = 5;
export const LONGUEUR_MOTIF_COMMERCE_MAX = 300;
export const LONGUEUR_AUDIT_COMMERCE_MAX = 100;

/** Le franc CFA ne porte pas de décimale : un montant est un entier positif. */
export const MONTANT_COMMERCE_MIN = 0;
export const MONTANT_COMMERCE_MAX = 999_999_999_999;

const MOTIF_REFERENCE = /^[A-Z0-9]+(?:-[A-Z0-9]+)*$/;

/** Vrai si la référence respecte le format technique du back-office. */
export function referenceCommerceValide(reference: unknown): boolean {
  return (
    typeof reference === "string" &&
    reference.length >= LONGUEUR_REFERENCE_COMMERCE_MIN &&
    reference.length <= LONGUEUR_REFERENCE_COMMERCE_MAX &&
    MOTIF_REFERENCE.test(reference)
  );
}

/**
 * Vrai si l’URL est une preuve ou une facture réellement affichable.
 *
 * Seul HTTPS est accepté : un lien `javascript:` ou `data:` dans une preuve de
 * paiement serait une injection déguisée en document comptable.
 */
export function urlHttpsValide(valeur: unknown): boolean {
  if (typeof valeur !== "string" || valeur.length > LONGUEUR_URL_COMMERCE_MAX) {
    return false;
  }
  try {
    const url = new URL(valeur);
    return url.protocol === "https:" && url.hostname.length > 0;
  } catch {
    return false;
  }
}

/* ------------------------------------------------------------------ */
/* Énumérations métier                                                */
/* ------------------------------------------------------------------ */

/** Types de commande du modèle Prisma `TypeCommande`. */
export const TYPES_COMMANDE = ["PLAN", "MEUBLE", "ACCOMPTE_CHANTIER"] as const;

export type TypeCommande = (typeof TYPES_COMMANDE)[number];

export const LIBELLES_TYPES_COMMANDE: Record<TypeCommande, string> = {
  PLAN: "Plan",
  MEUBLE: "Mobilier sur mesure",
  ACCOMPTE_CHANTIER: "Acompte chantier",
};

/** Statuts de commande du modèle Prisma `StatutCommande`. */
export const STATUTS_COMMANDE = [
  "EN_ATTENTE",
  "PAYE",
  "LIVRE",
  "ANNULE",
  "REMBOURSE",
] as const;

export type StatutCommande = (typeof STATUTS_COMMANDE)[number];

export const LIBELLES_STATUTS_COMMANDE: Record<StatutCommande, string> = {
  EN_ATTENTE: "En attente",
  PAYE: "Payée",
  LIVRE: "Livrée",
  ANNULE: "Annulée",
  REMBOURSE: "Remboursée",
};

/** Moyens de paiement du modèle Prisma `MoyenPaiement`. */
export const MOYENS_PAIEMENT = [
  "MTN_MOMO",
  "ORANGE_MONEY",
  "CARTE_BANCAIRE",
] as const;

export type MoyenPaiement = (typeof MOYENS_PAIEMENT)[number];

export const LIBELLES_MOYENS_PAIEMENT: Record<MoyenPaiement, string> = {
  MTN_MOMO: "MTN Mobile Money",
  ORANGE_MONEY: "Orange Money",
  CARTE_BANCAIRE: "Carte bancaire",
};

/** Statuts de paiement du modèle Prisma `StatutPaiement`. */
export const STATUTS_PAIEMENT = [
  "EN_ATTENTE",
  "SUCCES",
  "ECHEC",
  "REMBOURSE",
] as const;

export type StatutPaiement = (typeof STATUTS_PAIEMENT)[number];

export const LIBELLES_STATUTS_PAIEMENT: Record<StatutPaiement, string> = {
  EN_ATTENTE: "En attente",
  SUCCES: "Succès",
  ECHEC: "Échec",
  REMBOURSE: "Remboursé",
};

/** Actions tracées du journal commercial, catalogue fermé pour ce lot. */
export const ACTIONS_AUDIT_COMMERCE = [
  "COMMANDE_PAYEE",
  "COMMANDE_LIVREE",
  "COMMANDE_ANNULEE",
  "PAIEMENT_RECONCILIE",
  "PAIEMENT_ECHOUE",
  "PAIEMENT_REMBOURSE",
] as const;

export type ActionAuditCommerce = (typeof ACTIONS_AUDIT_COMMERCE)[number];

export const LIBELLES_ACTIONS_AUDIT_COMMERCE: Record<ActionAuditCommerce, string> = {
  COMMANDE_PAYEE: "Commande marquée payée",
  COMMANDE_LIVREE: "Commande livrée",
  COMMANDE_ANNULEE: "Commande annulée",
  PAIEMENT_RECONCILIE: "Paiement réconcilié",
  PAIEMENT_ECHOUE: "Paiement déclaré en échec",
  PAIEMENT_REMBOURSE: "Paiement remboursé",
};

/* ------------------------------------------------------------------ */
/* Machines à états                                                   */
/* ------------------------------------------------------------------ */

/**
 * Transitions de commande ouvertes à l’administration.
 *
 * `PAYE → REMBOURSE` n’est pas un bouton de commande : elle résulte du
 * remboursement d’un paiement, seule opération qui connaît la preuve et le
 * montant réellement encaissé. `LIVRE`, `ANNULE` et `REMBOURSE` sont terminaux.
 */
export const TRANSITIONS_COMMANDE: Record<
  StatutCommande,
  readonly StatutCommande[]
> = {
  EN_ATTENTE: ["PAYE", "ANNULE"],
  PAYE: ["LIVRE"],
  LIVRE: [],
  ANNULE: [],
  REMBOURSE: [],
};

export function transitionCommandeAutorisee(
  depuis: StatutCommande,
  vers: StatutCommande
): boolean {
  return TRANSITIONS_COMMANDE[depuis].includes(vers);
}

/** Motif de refus d’une transition de commande, ou `null` si elle est permise. */
export function raisonRefusTransitionCommande(
  commande: Pick<Commande, "statut" | "montantTotalFcfa" | "montantPayeFcfa">,
  vers: StatutCommande
): string | null {
  if (!transitionCommandeAutorisee(commande.statut, vers)) {
    if (commande.statut === "LIVRE") {
      return "Cette commande est livrée : son statut ne change plus.";
    }
    if (commande.statut === "ANNULE") {
      return "Cette commande est annulée : son statut ne change plus.";
    }
    if (commande.statut === "REMBOURSE") {
      return "Cette commande est remboursée : son statut ne change plus.";
    }
    if (vers === "REMBOURSE") {
      return "Le remboursement passe par le paiement, jamais par le statut de la commande.";
    }
    return (
      `Transition impossible de « ${LIBELLES_STATUTS_COMMANDE[commande.statut]} » ` +
      `vers « ${LIBELLES_STATUTS_COMMANDE[vers]} ».`
    );
  }

  if (vers === "PAYE" && commande.montantPayeFcfa < commande.montantTotalFcfa) {
    return "Le montant encaissé ne couvre pas encore le total de la commande.";
  }

  if (vers === "ANNULE" && commande.montantPayeFcfa > 0) {
    return "Une commande déjà encaissée ne s’annule pas : remboursez d’abord le paiement.";
  }

  if (vers === "LIVRE" && commande.montantPayeFcfa < commande.montantTotalFcfa) {
    return "Une commande non soldée ne peut pas être livrée.";
  }

  return null;
}

/**
 * Transitions de paiement.
 *
 * `SUCCES` ne se défait pas : un encaissement contesté se rembourse, il ne
 * redevient pas « en attente ». `ECHEC` et `REMBOURSE` sont terminaux.
 */
export const TRANSITIONS_PAIEMENT: Record<
  StatutPaiement,
  readonly StatutPaiement[]
> = {
  EN_ATTENTE: ["SUCCES", "ECHEC"],
  SUCCES: ["REMBOURSE"],
  ECHEC: [],
  REMBOURSE: [],
};

export function transitionPaiementAutorisee(
  depuis: StatutPaiement,
  vers: StatutPaiement
): boolean {
  return TRANSITIONS_PAIEMENT[depuis].includes(vers);
}

export function raisonRefusTransitionPaiement(
  depuis: StatutPaiement,
  vers: StatutPaiement
): string | null {
  if (transitionPaiementAutorisee(depuis, vers)) {
    return null;
  }
  if (depuis === "SUCCES" && vers === "EN_ATTENTE") {
    return "Un paiement encaissé ne redevient pas en attente : remboursez-le.";
  }
  if (depuis === "ECHEC") {
    return "Ce paiement est en échec : son statut ne change plus.";
  }
  if (depuis === "REMBOURSE") {
    return "Ce paiement est remboursé : son statut ne change plus.";
  }
  return (
    `Transition de paiement impossible de « ${LIBELLES_STATUTS_PAIEMENT[depuis]} » ` +
    `vers « ${LIBELLES_STATUTS_PAIEMENT[vers]} ».`
  );
}

/* ------------------------------------------------------------------ */
/* Invariants et calculs                                              */
/* ------------------------------------------------------------------ */

/** Somme réellement encaissée : seuls les paiements en succès comptent. */
export function montantPayeDepuisPaiements(
  paiements: readonly Pick<Paiement, "montantFcfa" | "statut">[]
): number {
  return paiements.reduce(
    (total, paiement) =>
      paiement.statut === "SUCCES" ? total + paiement.montantFcfa : total,
    0
  );
}

/** Somme déjà rendue au client, pour l’affichage du détail. */
export function montantRembourseDepuisPaiements(
  paiements: readonly Pick<Paiement, "montantFcfa" | "statut">[]
): number {
  return paiements.reduce(
    (total, paiement) =>
      paiement.statut === "REMBOURSE" ? total + paiement.montantFcfa : total,
    0
  );
}

/**
 * Statut d’une commande après un encaissement.
 *
 * Une commande ne quitte `EN_ATTENTE` que lorsque la totalité est couverte.
 * Elle n’est jamais rétrogradée par cette fonction : le passage à `LIVRE` ou
 * `REMBOURSE` appartient à une autre décision.
 */
export function statutCommandeApresEncaissement(
  commande: Pick<Commande, "statut" | "montantTotalFcfa">,
  montantPaye: number
): StatutCommande {
  if (commande.statut === "EN_ATTENTE" && montantPaye >= commande.montantTotalFcfa) {
    return "PAYE";
  }
  return commande.statut;
}

/**
 * Motif de refus d’une réconciliation, ou `null` si l’action est permise.
 *
 * Réconcilier, c’est affirmer qu’un paiement en attente a réellement été
 * encaissé. Trois conditions : la commande attend encore, la preuve CinetPay
 * existe, et le montant ne dépasse pas le reste dû.
 */
export function raisonRefusReconciliation(
  commande: Pick<Commande, "statut" | "montantTotalFcfa">,
  paiement: Pick<Paiement, "statut" | "montantFcfa" | "referenceCinetpay">,
  paiements: readonly Pick<Paiement, "montantFcfa" | "statut">[]
): string | null {
  if (paiement.statut !== "EN_ATTENTE") {
    return "Seul un paiement en attente peut être réconcilié.";
  }
  if (commande.statut !== "EN_ATTENTE") {
    return "Seule une commande en attente peut recevoir une réconciliation.";
  }
  if (paiement.referenceCinetpay === null) {
    return "Aucune référence CinetPay : la preuve manque pour réconcilier ce paiement.";
  }

  const apres = montantPayeDepuisPaiements(paiements) + paiement.montantFcfa;
  if (apres > commande.montantTotalFcfa) {
    return "Ce paiement dépasserait le total de la commande.";
  }
  return null;
}

/** Motif de refus de déclarer un échec, ou `null` si l’action est permise. */
export function raisonRefusEchecPaiement(
  paiement: Pick<Paiement, "statut">
): string | null {
  if (paiement.statut !== "EN_ATTENTE") {
    return "Seul un paiement en attente peut être déclaré en échec.";
  }
  return null;
}

/**
 * Motif de refus d’un remboursement, ou `null` si l’action est permise.
 *
 * Le lot ne couvre que le remboursement intégral d’une commande payée, non
 * livrée, dont un seul paiement a réussi. Un remboursement partiel ou un
 * remboursement après livraison demandent une règle commerciale et une trace
 * comptable qui n’existent pas encore : mieux vaut refuser que simuler.
 */
export function raisonRefusRemboursement(
  commande: Pick<Commande, "statut" | "montantPayeFcfa">,
  paiement: Pick<Paiement, "id" | "statut" | "montantFcfa">,
  paiements: readonly Pick<Paiement, "id" | "statut">[]
): string | null {
  if (paiement.statut !== "SUCCES") {
    return "Seul un paiement encaissé peut être remboursé.";
  }
  if (commande.statut === "LIVRE") {
    return "Une commande livrée ne se rembourse plus depuis le back-office.";
  }
  if (commande.statut !== "PAYE") {
    return "Seule une commande payée peut être remboursée.";
  }

  const autresSucces = paiements.filter(
    (candidat) => candidat.id !== paiement.id && candidat.statut === "SUCCES"
  );
  if (autresSucces.length > 0) {
    return "Un remboursement partiel n’est pas exposé : la commande porte plusieurs paiements encaissés.";
  }

  if (paiement.montantFcfa !== commande.montantPayeFcfa) {
    return "Le remboursement doit porter sur la totalité du montant encaissé.";
  }
  return null;
}

/* ------------------------------------------------------------------ */
/* Motif et audit                                                     */
/* ------------------------------------------------------------------ */

/** Vrai si le motif est exploitable par un humain, pas un clic déguisé. */
export function motifValide(motif: unknown): boolean {
  return (
    typeof motif === "string" &&
    motif.trim().length >= LONGUEUR_MOTIF_COMMERCE_MIN &&
    motif.trim().length <= LONGUEUR_MOTIF_COMMERCE_MAX
  );
}

/** Motif de refus d’un motif, dans la langue de l’écran. */
export function raisonRefusMotif(motif: string): string | null {
  const propre = motif.trim();
  if (propre.length < LONGUEUR_MOTIF_COMMERCE_MIN) {
    return `Motif requis : au moins ${LONGUEUR_MOTIF_COMMERCE_MIN} caractères.`;
  }
  if (propre.length > LONGUEUR_MOTIF_COMMERCE_MAX) {
    return `Motif trop long : ${LONGUEUR_MOTIF_COMMERCE_MAX} caractères au maximum.`;
  }
  return null;
}

/**
 * Ajoute une ligne d’audit, en gardant les plus récentes.
 *
 * Une trace n’est pas un journal sans fin : au-delà de la borne, les plus
 * anciennes lignes cèdent la place. La ligne ajoutée n’est jamais rejetée pour
 * cause de volume — perdre la transition courante serait pire que perdre son
 * origine.
 */
export function ajouterLigneAudit(
  audit: readonly LigneAuditCommerce[],
  ligne: LigneAuditCommerce
): LigneAuditCommerce[] {
  return [...audit, ligne].slice(-LONGUEUR_AUDIT_COMMERCE_MAX);
}

/* ------------------------------------------------------------------ */
/* Filtrage et tri                                                    */
/* ------------------------------------------------------------------ */

/** Filtre les commandes sans les réordonner. */
export function filtrerCommandes(
  commandes: readonly Commande[],
  filtres: FiltresCommandes
): Commande[] {
  const recherche = normaliserComparaison(filtres.recherche.trim());

  return commandes.filter((commande) => {
    if (filtres.statut !== null && commande.statut !== filtres.statut) {
      return false;
    }
    if (filtres.type !== null && commande.type !== filtres.type) {
      return false;
    }
    if (recherche.length === 0) {
      return true;
    }
    return [
      commande.reference,
      commande.clientNom,
      commande.clientEmail ?? "",
      commande.referenceArticle ?? "",
    ].some((texte) => normaliserComparaison(texte).includes(recherche));
  });
}

/** Trie les commandes par dernière modification, puis par référence. */
export function trierCommandes(commandes: readonly Commande[]): Commande[] {
  return [...commandes].sort((a, b) => {
    const difference = Date.parse(b.misAJourLe) - Date.parse(a.misAJourLe);
    return difference !== 0
      ? difference
      : a.reference.localeCompare(b.reference, "fr");
  });
}

/** Filtre les paiements sans les réordonner. */
export function filtrerPaiements(
  paiements: readonly Paiement[],
  filtres: FiltresPaiements
): Paiement[] {
  const recherche = normaliserComparaison(filtres.recherche.trim());

  return paiements.filter((paiement) => {
    if (filtres.statut !== null && paiement.statut !== filtres.statut) {
      return false;
    }
    if (filtres.moyen !== null && paiement.moyen !== filtres.moyen) {
      return false;
    }
    if (recherche.length === 0) {
      return true;
    }
    return [
      paiement.referenceCinetpay ?? "",
      paiement.commandeReference,
      paiement.clientNom,
    ].some((texte) => normaliserComparaison(texte).includes(recherche));
  });
}

/** Trie les paiements du plus récent au plus ancien, puis par référence. */
export function trierPaiements(paiements: readonly Paiement[]): Paiement[] {
  return [...paiements].sort((a, b) => {
    const difference = Date.parse(b.recuLe) - Date.parse(a.recuLe);
    return difference !== 0
      ? difference
      : (a.referenceCinetpay ?? "").localeCompare(b.referenceCinetpay ?? "", "fr");
  });
}
