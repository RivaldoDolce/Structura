import {
  dateJourValide,
  erreursSaisieDevis,
  raisonRefusReferenceDevis,
  referenceDepuisClient,
} from "@/domaine/devis";

import type { ErreursSaisieDevis } from "@/domaine/devis";
import type {
  Devis,
  SaisieCreationDevis,
  SaisieDevis,
} from "@/schemas/devis";

/**
 * Valeurs du formulaire de devis, entre le DTO et les champs HTML.
 *
 * Le formulaire manipule des chaînes ; le schéma attend des nombres, des dates
 * civiles et des `null`. Cette couche est la seule à convertir, dans les deux
 * sens. Un montant mal tapé devient `NaN` et le domaine le refuse avec un
 * message lisible, plutôt qu'un `0` silencieux qui changerait le prix.
 *
 * L'historique est conservé dans les valeurs pour être renvoyé intact, mais il
 * n'est jamais rendu comme un champ : c'est une trace, pas une saisie.
 */
export interface ValeursFormulaireDevis {
  reference: string;
  leadId: string;
  clientNom: string;
  clientEmail: string;
  clientTelephone: string;
  montantEstime: string;
  montantFinal: string;
  expiration: string;
  pdfMediaId: string;
  notes: string;
  historique: string;
}

export type ErreursFormulaireDevis = ErreursSaisieDevis & {
  reference?: string;
};

export const VALEURS_DEVIS_VIDES: ValeursFormulaireDevis = {
  reference: "",
  leadId: "",
  clientNom: "",
  clientEmail: "",
  clientTelephone: "",
  montantEstime: "",
  montantFinal: "",
  expiration: "",
  pdfMediaId: "",
  notes: "",
  historique: "",
};

export function valeursDevisVierges(): ValeursFormulaireDevis {
  return { ...VALEURS_DEVIS_VIDES };
}

export function valeursDepuisDevis(devis: Devis): ValeursFormulaireDevis {
  return {
    reference: devis.reference,
    leadId: devis.leadId ?? "",
    clientNom: devis.clientNom,
    clientEmail: devis.clientEmail ?? "",
    clientTelephone: devis.clientTelephone ?? "",
    montantEstime: String(devis.montantEstime),
    montantFinal: devis.montantFinal === null ? "" : String(devis.montantFinal),
    expiration: devis.expiration ?? "",
    pdfMediaId: devis.pdf ?? "",
    notes: devis.notes ?? "",
    historique: devis.historique ?? "",
  };
}

/** Valeurs de formulaire → saisie d'édition. */
export function versSaisieDevis(valeurs: ValeursFormulaireDevis): SaisieDevis {
  return {
    leadId: videEnNull(valeurs.leadId),
    clientNom: valeurs.clientNom,
    clientEmail: videEnNull(valeurs.clientEmail),
    clientTelephone: videEnNull(valeurs.clientTelephone),
    montantEstime: versMontant(valeurs.montantEstime),
    montantFinal: videEnNull(valeurs.montantFinal) === null
      ? null
      : versMontant(valeurs.montantFinal),
    expiration: videEnNull(valeurs.expiration),
    pdf: videEnNull(valeurs.pdfMediaId),
    notes: videEnNull(valeurs.notes),
    historique: videEnNull(valeurs.historique),
  };
}

/** Valeurs de formulaire → saisie de création, avec sa référence technique. */
export function versSaisieCreationDevis(
  valeurs: ValeursFormulaireDevis
): SaisieCreationDevis {
  return {
    ...versSaisieDevis(valeurs),
    reference: valeurs.reference.trim(),
  };
}

/**
 * Erreurs de la saisie courante, champ par champ.
 *
 * La référence n'est jugée qu'à la création : la figer après coup empêcherait
 * de corriger un devis dont la règle de référence aurait changé.
 */
export function erreursFormulaireDevis(
  valeurs: ValeursFormulaireDevis,
  mode: "creation" | "edition"
): ErreursFormulaireDevis {
  const erreurs: ErreursFormulaireDevis = erreursSaisieDevis(versSaisieDevis(valeurs));

  if (mode === "creation") {
    const refus = raisonRefusReferenceDevis(valeurs.reference.trim());
    if (refus !== null) {
      erreurs.reference = refus;
    }
  }

  if (valeurs.expiration !== "" && !dateJourValide(valeurs.expiration)) {
    erreurs.expiration = "Date d'expiration invalide (AAAA-MM-JJ).";
  }

  return erreurs;
}

export function referenceProposee(clientNom: string): string {
  return referenceDepuisClient(clientNom);
}

function videEnNull(valeur: string): string | null {
  const texte = valeur.trim();
  return texte.length === 0 ? null : texte;
}

function versMontant(valeur: string): number {
  const texte = valeur.trim();
  return texte.length === 0 ? Number.NaN : Number(texte);
}
