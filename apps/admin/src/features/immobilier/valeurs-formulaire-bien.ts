import {
  erreursSaisieBien,
  raisonRefusReferenceBien,
  referenceDepuisTitre,
} from "@/domaine/immobilier";

import type { ErreursSaisieBien } from "@/domaine/immobilier";
import type { BienImmobilier, SaisieBien } from "@/schemas/immobilier";

export interface ValeursFormulaireBien {
  reference: string;
  titre: string;
  typeTransaction: string;
  localisation: string;
  quartier: string;
  prixFcfa: string;
  surfaceM2: string;
  nbPieces: string;
  nbChambres: string;
  description: string;
  documentsJuridiques: string[];
  couvertureMediaId: string;
  galerie: string[];
}

export type ErreursFormulaireBien = ErreursSaisieBien & { reference?: string };

export const VALEURS_BIEN_VIDES: ValeursFormulaireBien = {
  reference: "",
  titre: "",
  typeTransaction: "",
  localisation: "",
  quartier: "",
  prixFcfa: "",
  surfaceM2: "",
  nbPieces: "",
  nbChambres: "",
  description: "",
  documentsJuridiques: [],
  couvertureMediaId: "",
  galerie: [],
};

export function valeursBienVierges(): ValeursFormulaireBien {
  return { ...VALEURS_BIEN_VIDES, documentsJuridiques: [], galerie: [] };
}

export function valeursDepuisBien(bien: BienImmobilier): ValeursFormulaireBien {
  return {
    reference: bien.reference,
    titre: bien.titre,
    typeTransaction: bien.typeTransaction,
    localisation: bien.localisation,
    quartier: bien.quartier ?? "",
    prixFcfa: String(bien.prixFcfa),
    surfaceM2: bien.surfaceM2 === null ? "" : String(bien.surfaceM2),
    nbPieces: bien.nbPieces === null ? "" : String(bien.nbPieces),
    nbChambres: bien.nbChambres === null ? "" : String(bien.nbChambres),
    description: bien.description ?? "",
    documentsJuridiques: [...bien.documentsJuridiques],
    couvertureMediaId: bien.couvertureMediaId ?? "",
    galerie: [...bien.galerie],
  };
}

export function versSaisieBien(valeurs: ValeursFormulaireBien): SaisieBien {
  return {
    titre: valeurs.titre,
    typeTransaction: valeurs.typeTransaction as SaisieBien["typeTransaction"],
    localisation: valeurs.localisation,
    quartier: videEnNull(valeurs.quartier),
    prixFcfa: versEntier(valeurs.prixFcfa),
    surfaceM2: versEntierFacultatif(valeurs.surfaceM2),
    nbPieces: versEntierFacultatif(valeurs.nbPieces),
    nbChambres: versEntierFacultatif(valeurs.nbChambres),
    description: videEnNull(valeurs.description),
    documentsJuridiques: [...valeurs.documentsJuridiques],
    couvertureMediaId: videEnNull(valeurs.couvertureMediaId),
    galerie: [...valeurs.galerie],
  };
}

export function versSaisieCreationBien(
  valeurs: ValeursFormulaireBien
): import("@/schemas/immobilier").SaisieCreationBien {
  return {
    ...versSaisieBien(valeurs),
    reference: valeurs.reference.trim(),
  };
}

export function erreursFormulaireBien(
  valeurs: ValeursFormulaireBien,
  mode: "creation" | "edition"
): ErreursFormulaireBien {
  const erreurs: ErreursFormulaireBien = erreursSaisieBien(versSaisieBien(valeurs));

  if (mode === "creation") {
    const refus = raisonRefusReferenceBien(valeurs.reference.trim());
    if (refus !== null) {
      erreurs.reference = refus;
    }
  }

  return erreurs;
}

export function referenceProposee(titre: string): string {
  return referenceDepuisTitre(titre);
}

function videEnNull(valeur: string): string | null {
  const texte = valeur.trim();
  return texte.length === 0 ? null : texte;
}

function versEntierFacultatif(valeur: string): number | null {
  const texte = valeur.trim();
  if (texte.length === 0) {
    return null;
  }
  if (!/^\d+$/.test(texte)) {
    return Number.NaN;
  }
  return Number(texte);
}

function versEntier(valeur: string): number {
  const texte = valeur.trim();
  if (!/^\d+$/.test(texte)) {
    return Number.NaN;
  }
  return Number(texte);
}
