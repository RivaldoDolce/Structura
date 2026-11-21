import { erreursSaisieProduit, raisonRefusReferenceProduit, referenceDepuisNom } from "@/domaine/ebenisterie";

import type { ErreursSaisieProduit } from "@/domaine/ebenisterie";
import type { ProduitEbenisterie, SaisieCreationProduit, SaisieProduit } from "@/schemas/ebenisterie";

/**
 * Valeurs du formulaire d'un produit, entre le DTO et les champs HTML.
 *
 * Le formulaire manipule des chaînes — un `<input>` ne connaît pas les
 * nombres, et un champ vide n'est pas `null` — tandis que le schéma attend
 * des types fermés. Cette couche est la seule à faire la conversion, dans les
 * deux sens, pour que le composant ne réinvente pas la règle à chaque champ.
 *
 * `options` est une zone de texte, une ligne par trait : c'est la forme la
 * plus directe pour corriger un mot, et une ligne vide n'est qu'une mise en
 * forme, pas une donnée à refuser.
 */
export interface ValeursFormulaireProduit {
  reference: string;
  nom: string;
  essenceBois: string;
  prixFcfa: string;
  longueurCm: string;
  largeurCm: string;
  hauteurCm: string;
  description: string;
  options: string;
  couvertureMediaId: string;
  galerie: string[];
}

/** Erreurs du formulaire : celles du domaine, plus la référence de création. */
export type ErreursFormulaireProduit = ErreursSaisieProduit & { reference?: string };

export const VALEURS_PRODUIT_VIDES: ValeursFormulaireProduit = {
  reference: "",
  nom: "",
  essenceBois: "",
  prixFcfa: "",
  longueurCm: "",
  largeurCm: "",
  hauteurCm: "",
  description: "",
  options: "",
  couvertureMediaId: "",
  galerie: [],
};

/**
 * Valeurs vierges, avec un tableau neuf.
 *
 * Le formulaire ne modifie jamais son état initial en place, mais deux
 * créations successives ne doivent pas partager le même tableau par accident.
 */
export function valeursProduitVierges(): ValeursFormulaireProduit {
  return { ...VALEURS_PRODUIT_VIDES, galerie: [] };
}

/** DTO → valeurs de formulaire. */
export function valeursDepuisProduit(produit: ProduitEbenisterie): ValeursFormulaireProduit {
  return {
    reference: produit.reference,
    nom: produit.nom,
    essenceBois: produit.essenceBois,
    prixFcfa: String(produit.prixFcfa),
    longueurCm: produit.longueurCm === null ? "" : String(produit.longueurCm),
    largeurCm: produit.largeurCm === null ? "" : String(produit.largeurCm),
    hauteurCm: produit.hauteurCm === null ? "" : String(produit.hauteurCm),
    description: produit.description ?? "",
    options: produit.options.join("\n"),
    couvertureMediaId: produit.couvertureMediaId ?? "",
    galerie: [...produit.galerie],
  };
}

/** Valeurs de formulaire → saisie d'édition. */
export function versSaisieProduit(valeurs: ValeursFormulaireProduit): SaisieProduit {
  return {
    nom: valeurs.nom,
    essenceBois: valeurs.essenceBois as SaisieProduit["essenceBois"],
    prixFcfa: versEntier(valeurs.prixFcfa),
    longueurCm: versEntierFacultatif(valeurs.longueurCm),
    largeurCm: versEntierFacultatif(valeurs.largeurCm),
    hauteurCm: versEntierFacultatif(valeurs.hauteurCm),
    description: videEnNull(valeurs.description),
    options: lignesDe(valeurs.options),
    couvertureMediaId: videEnNull(valeurs.couvertureMediaId),
    galerie: [...valeurs.galerie],
  };
}

/** Valeurs de formulaire → saisie de création, avec sa référence technique. */
export function versSaisieCreationProduit(
  valeurs: ValeursFormulaireProduit
): SaisieCreationProduit {
  return {
    ...versSaisieProduit(valeurs),
    reference: valeurs.reference.trim(),
  };
}

/**
 * Erreurs de la saisie courante, champ par champ.
 *
 * La référence n'est jugée qu'à la création : en édition, elle est figée et
 * un ancien produit peut porter une forme que la règle actuelle refuserait.
 * La bloquer interdirait de corriger son nom, ce qui n'a aucun rapport.
 */
export function erreursFormulaireProduit(
  valeurs: ValeursFormulaireProduit,
  mode: "creation" | "edition"
): ErreursFormulaireProduit {
  const erreurs: ErreursFormulaireProduit = erreursSaisieProduit(versSaisieProduit(valeurs));

  if (mode === "creation") {
    const refus = raisonRefusReferenceProduit(valeurs.reference.trim());
    if (refus !== null) {
      erreurs.reference = refus;
    }
  }

  return erreurs;
}

/**
 * Référence proposée à partir du nom.
 *
 * Le formulaire ne l'applique que tant que l'opérateur n'a pas touché le
 * champ : une référence corrigée à la main ne doit jamais être écrasée par une
 * frappe dans le nom.
 */
export function referenceProposee(nom: string): string {
  return referenceDepuisNom(nom);
}

function videEnNull(valeur: string): string | null {
  const texte = valeur.trim();
  return texte.length === 0 ? null : texte;
}

/** Entier facultatif : vide devient `null`, illisible devient `NaN`. */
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

/** Prix obligatoire : vide ou illisible devient `NaN`, jamais `0`. */
function versEntier(valeur: string): number {
  const texte = valeur.trim();
  if (!/^\d+$/.test(texte)) {
    return Number.NaN;
  }
  return Number(texte);
}

/** Découpe une option par ligne, sans garder les lignes vides. */
function lignesDe(valeur: string): string[] {
  return valeur
    .split("\n")
    .map((ligne) => ligne.trim())
    .filter((ligne) => ligne.length > 0);
}