import {
  erreursSaisieLead,
  raisonRefusReferenceLead,
  referenceDepuisNom,
} from "@/domaine/leads";

import type { ErreursSaisieLead } from "@/domaine/leads";
import type { Lead, SaisieCreationLead, SaisieLead } from "@/schemas/leads";

/**
 * Valeurs du formulaire de lead, entre le DTO et les champs HTML.
 *
 * Le formulaire manipule des chaînes ; le schéma attend des nombres et des
 * `null`. Cette couche est la seule à convertir, dans les deux sens.
 *
 * Le statut et le score n'y figurent pas : le statut se gagne par une
 * transition explicite depuis la liste, et le score est calculé par le domaine
 * à partir de la source et du budget. Les exposer dans un champ laisserait
 * croire qu'ils se corrigent à la main.
 */
export interface ValeursFormulaireLead {
  reference: string;
  nom: string;
  source: string;
  telephone: string;
  email: string;
  ville: string;
  budget: string;
  besoin: string;
  assigne: string;
}

export type ErreursFormulaireLead = ErreursSaisieLead & { reference?: string };

export const VALEURS_LEAD_VIDES: ValeursFormulaireLead = {
  reference: "",
  nom: "",
  source: "",
  telephone: "",
  email: "",
  ville: "",
  budget: "",
  besoin: "",
  assigne: "",
};

export function valeursLeadVierges(): ValeursFormulaireLead {
  return { ...VALEURS_LEAD_VIDES };
}

export function valeursDepuisLead(lead: Lead): ValeursFormulaireLead {
  return {
    reference: lead.reference,
    nom: lead.nom,
    source: lead.source,
    telephone: lead.telephone ?? "",
    email: lead.email ?? "",
    ville: lead.ville ?? "",
    budget: lead.budget !== null ? String(lead.budget) : "",
    besoin: lead.besoin ?? "",
    assigne: lead.assigne ?? "",
  };
}

export function versSaisieLead(valeurs: ValeursFormulaireLead): SaisieLead {
  return {
    nom: valeurs.nom,
    source: valeurs.source as SaisieLead["source"],
    telephone: valeurs.telephone === "" ? undefined : valeurs.telephone,
    email: valeurs.email === "" ? undefined : valeurs.email,
    ville: valeurs.ville === "" ? undefined : valeurs.ville,
    budget: valeurs.budget === "" ? undefined : Number(valeurs.budget),
    besoin: valeurs.besoin === "" ? undefined : valeurs.besoin,
    assigne: valeurs.assigne === "" ? undefined : valeurs.assigne,
  };
}

export function versSaisieCreationLead(
  valeurs: ValeursFormulaireLead
): SaisieCreationLead {
  return {
    ...versSaisieLead(valeurs),
    reference: valeurs.reference.trim(),
  };
}

export function erreursFormulaireLead(
  valeurs: ValeursFormulaireLead,
  mode: "creation" | "edition"
): ErreursFormulaireLead {
  const erreurs: ErreursFormulaireLead = erreursSaisieLead(versSaisieLead(valeurs));

  if (mode === "creation") {
    const refus = raisonRefusReferenceLead(valeurs.reference.trim());
    if (refus !== null) {
      erreurs.reference = refus;
    }
  }

  return erreurs;
}

export function referenceProposee(nom: string): string {
  return referenceDepuisNom(nom);
}
