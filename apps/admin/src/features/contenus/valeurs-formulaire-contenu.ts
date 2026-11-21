import { LIBELLES_TYPE_CONTENU, erreursSaisieContenu } from "@/domaine/contenu";

import type { ChampSaisieContenu, TypeContenu } from "@/domaine/contenu";
import type { Contenu, SaisieContenu, SaisieCreationContenu } from "@/schemas/contenu";

/**
 * Valeurs du formulaire de contenu, et conversions pures vers le dépôt.
 *
 * Le formulaire est le seul endroit où une saisie devient une phrase du
 * service : ces conversions vivent donc hors du composant, testables sans DOM.
 * Les champs facultatifs y sont des chaînes vides — c'est ce qu'un `<input>`
 * sait rendre — et redeviennent `null` au moment de l'envoi, une seule fois.
 *
 * Le type est absent des valeurs d'édition : il est figé après création. En
 * création, il vaut chaîne vide tant que l'opérateur n'a pas choisi, pour
 * qu'aucun type par défaut ne soit créé par inadvertance.
 */
export interface ValeursFormulaireContenu {
  type: TypeContenu | "";
  titre: string;
  slug: string;
  sectionId: string;
  /** Chaîne vide : aucune catégorie. */
  categorieId: string;
  extrait: string;
  contenu: string;
  /** Chaîne vide : aucune couverture. */
  couvertureMediaId: string;
  seoTitre: string;
  seoDescription: string;
}

/** Erreurs affichables, champ par champ, type compris. */
export type ErreursFormulaireContenu = Partial<Record<ChampSaisieContenu | "type", string>>;

export function valeursVierges(): ValeursFormulaireContenu {
  return {
    type: "",
    titre: "",
    slug: "",
    sectionId: "",
    categorieId: "",
    extrait: "",
    contenu: "",
    couvertureMediaId: "",
    seoTitre: "",
    seoDescription: "",
  };
}

export function valeursDepuisContenu(contenu: Contenu): ValeursFormulaireContenu {
  return {
    type: contenu.type,
    titre: contenu.titre,
    slug: contenu.slug,
    sectionId: contenu.sectionId,
    categorieId: contenu.categorieId ?? "",
    extrait: contenu.extrait ?? "",
    contenu: contenu.contenu ?? "",
    couvertureMediaId: contenu.couvertureMediaId ?? "",
    seoTitre: contenu.seoTitre ?? "",
    seoDescription: contenu.seoDescription ?? "",
  };
}

export function versSaisieModification(valeurs: ValeursFormulaireContenu): SaisieContenu {
  return {
    sectionId: valeurs.sectionId,
    categorieId: valeurs.categorieId === "" ? null : valeurs.categorieId,
    titre: valeurs.titre.trim(),
    slug: valeurs.slug.trim(),
    extrait: texteOuNull(valeurs.extrait),
    contenu: texteOuNull(valeurs.contenu),
    couvertureMediaId: valeurs.couvertureMediaId === "" ? null : valeurs.couvertureMediaId,
    seoTitre: texteOuNull(valeurs.seoTitre),
    seoDescription: texteOuNull(valeurs.seoDescription),
  };
}

export function versSaisieCreation(
  valeurs: ValeursFormulaireContenu & { type: TypeContenu }
): SaisieCreationContenu {
  return { ...versSaisieModification(valeurs), type: valeurs.type };
}

/**
 * Erreurs du formulaire avant envoi.
 *
 * Le type est vérifié ici et pas dans le domaine : il n'existe que dans la
 * saisie de création, et le formulaire doit l'exiger avant même de construire
 * une saisie complète. Les autres règles viennent du domaine, sans recopie.
 */
export function erreursFormulaireContenu(
  valeurs: ValeursFormulaireContenu
): ErreursFormulaireContenu {
  const erreurs: ErreursFormulaireContenu = erreursSaisieContenu(
    versSaisieModification(valeurs)
  );
  if (valeurs.type === "") {
    erreurs.type = "Choisissez le type du contenu : il ne se change plus après création.";
  }
  return erreurs;
}

/** Aperçu éditorial : ce que la carte publique montrerait, sans l'inventer. */
export interface ApercuContenu {
  typeLibelle: string;
  titre: string;
  extrait: string | null;
  sectionNom: string;
  categorieNom: string | null;
  seoTitre: string | null;
  seoDescription: string | null;
}

export function apercuDepuisValeurs(
  valeurs: ValeursFormulaireContenu,
  section: { nom: string } | undefined,
  categorie: { nom: string } | undefined
): ApercuContenu {
  return {
    typeLibelle: valeurs.type === "" ? "Type à choisir" : LIBELLES_TYPE_CONTENU[valeurs.type],
    titre: valeurs.titre.trim() || "Titre du contenu",
    extrait: valeurs.extrait.trim() || null,
    sectionNom: section?.nom ?? "Section à choisir",
    categorieNom: categorie?.nom ?? null,
    seoTitre: valeurs.seoTitre.trim() || null,
    seoDescription: valeurs.seoDescription.trim() || null,
  };
}

function texteOuNull(valeur: string): string | null {
  const nettoye = valeur.trim();
  return nettoye.length === 0 ? null : nettoye;
}
