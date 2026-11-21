import { erreursSaisiePlan, raisonRefusReference, referenceDepuisTitre } from "@/domaine/plan";

import type { ErreursSaisiePlan } from "@/domaine/plan";
import type { Plan, SaisieCreationPlan, SaisiePlan } from "@/schemas/plan";

/**
 * Valeurs du formulaire de plan, entre le DTO et les champs HTML.
 *
 * Le formulaire manipule des chaînes — un `<input>` ne connaît pas les nombres,
 * et un champ vide n'est pas `null` — tandis que le schéma attend des types
 * fermés. Cette couche est la seule à faire la conversion, dans les deux sens,
 * pour que le composant ne réinvente pas la règle à chaque champ.
 *
 * `caracteristiques` est une zone de texte, une ligne par trait : c'est la
 * forme la plus directe pour corriger un mot, et une ligne vide n'est qu'une
 * mise en forme, pas une donnée à refuser.
 */
export interface ValeursFormulairePlan {
  reference: string;
  titre: string;
  typeBatiment: string;
  prixFcfa: string;
  superficieM2: string;
  nbNiveaux: string;
  nbChambres: string;
  nbSallesDeBain: string;
  description: string;
  caracteristiques: string;
  couvertureMediaId: string;
  fichierMediaId: string;
  galerie: string[];
}

/** Erreurs du formulaire : celles du domaine, plus la référence de création. */
export type ErreursFormulairePlan = ErreursSaisiePlan & { reference?: string };

export const VALEURS_PLAN_VIDES: ValeursFormulairePlan = {
  reference: "",
  titre: "",
  typeBatiment: "",
  prixFcfa: "",
  superficieM2: "",
  nbNiveaux: "",
  nbChambres: "",
  nbSallesDeBain: "",
  description: "",
  caracteristiques: "",
  couvertureMediaId: "",
  fichierMediaId: "",
  galerie: [],
};

/**
 * Valeurs vierges, avec un tableau neuf.
 *
 * Le formulaire ne modifie jamais son état initial en place, mais deux
 * créations successives ne doivent pas partager le même tableau par accident :
 * une référence oubliée transformerait la seconde saisie en copie de la
 * première.
 */
export function valeursPlanVierges(): ValeursFormulairePlan {
  return { ...VALEURS_PLAN_VIDES, galerie: [] };
}

/** DTO → valeurs de formulaire. */
export function valeursDepuisPlan(plan: Plan): ValeursFormulairePlan {
  return {
    reference: plan.reference,
    titre: plan.titre,
    typeBatiment: plan.typeBatiment,
    prixFcfa: String(plan.prixFcfa),
    superficieM2: plan.superficieM2 === null ? "" : String(plan.superficieM2),
    nbNiveaux: plan.nbNiveaux === null ? "" : String(plan.nbNiveaux),
    nbChambres: plan.nbChambres === null ? "" : String(plan.nbChambres),
    nbSallesDeBain: plan.nbSallesDeBain === null ? "" : String(plan.nbSallesDeBain),
    description: plan.description ?? "",
    caracteristiques: plan.caracteristiques.join("\n"),
    couvertureMediaId: plan.couvertureMediaId ?? "",
    fichierMediaId: plan.fichierMediaId ?? "",
    galerie: [...plan.galerie],
  };
}

/**
 * Valeurs de formulaire → saisie d'édition.
 *
 * Les textes facultatifs vides deviennent `null` : le schéma refuse une chaîne
 * vide, qui serait une deuxième façon de dire l'absence. Un nombre mal tapé
 * devient `NaN` et traverse la couche de type : le domaine le refusera avec un
 * message lisible, plutôt qu'un `0` silencieux qui changerait le prix.
 */
export function versSaisiePlan(valeurs: ValeursFormulairePlan): SaisiePlan {
  return {
    titre: valeurs.titre,
    typeBatiment: valeurs.typeBatiment as SaisiePlan["typeBatiment"],
    prixFcfa: versPrix(valeurs.prixFcfa),
    superficieM2: versEntier(valeurs.superficieM2),
    nbNiveaux: versEntier(valeurs.nbNiveaux),
    nbChambres: versEntier(valeurs.nbChambres),
    nbSallesDeBain: versEntier(valeurs.nbSallesDeBain),
    description: videEnNull(valeurs.description),
    caracteristiques: lignesDe(valeurs.caracteristiques),
    couvertureMediaId: videEnNull(valeurs.couvertureMediaId),
    fichierMediaId: videEnNull(valeurs.fichierMediaId),
    galerie: [...valeurs.galerie],
  };
}

/** Valeurs de formulaire → saisie de création, avec sa référence technique. */
export function versSaisieCreationPlan(
  valeurs: ValeursFormulairePlan
): SaisieCreationPlan {
  return {
    ...versSaisiePlan(valeurs),
    reference: valeurs.reference.trim(),
  };
}

/**
 * Erreurs de la saisie courante, champ par champ.
 *
 * La référence n'est jugée qu'à la création : en édition, elle est figée et
 * un ancien plan peut porter une forme que la règle actuelle refuserait. La
 * bloquer interdirait de corriger son titre, ce qui n'a aucun rapport.
 */
export function erreursFormulairePlan(
  valeurs: ValeursFormulairePlan,
  mode: "creation" | "edition"
): ErreursFormulairePlan {
  const erreurs: ErreursFormulairePlan = erreursSaisiePlan(versSaisiePlan(valeurs));

  if (mode === "creation") {
    const refus = raisonRefusReference(valeurs.reference.trim());
    if (refus !== null) {
      erreurs.reference = refus;
    }
  }

  return erreurs;
}

/**
 * Référence proposée à partir du titre.
 *
 * Le formulaire ne l'applique que tant que l'opérateur n'a pas touché le
 * champ : une référence corrigée à la main ne doit jamais être écrasée par une
 * frappe dans le titre.
 */
export function referenceProposee(titre: string): string {
  return referenceDepuisTitre(titre);
}

function videEnNull(valeur: string): string | null {
  const texte = valeur.trim();
  return texte.length === 0 ? null : texte;
}

/**
 * Entier facultatif : vide devient `null`, illisible devient `NaN`.
 *
 * `NaN` n'est pas un accident : c'est la façon de laisser le domaine écrire le
 * refus, au lieu de convertir « 2 500 000 » en 2 sans que personne ne le voie.
 */
function versEntier(valeur: string): number | null {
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
function versPrix(valeur: string): number {
  const texte = valeur.trim();
  if (!/^\d+$/.test(texte)) {
    return Number.NaN;
  }
  return Number(texte);
}

/** Découpe une caractéristique par ligne, sans garder les lignes vides. */
function lignesDe(valeur: string): string[] {
  return valeur
    .split("\n")
    .map((ligne) => ligne.trim())
    .filter((ligne) => ligne.length > 0);
}
