import { schemaIdentifiant, schemaSlug } from "@/schemas/base";

import { raisonRefusImage } from "./media";
import { normaliserComparaison, slugifier } from "./texte";

import type { CibleImage } from "./media";
import type { Contenu, FiltresContenus, SaisieContenu } from "@/schemas/contenu";

/**
 * Règles métier des contenus génériques (cahier §8).
 *
 * Elles vivent dans le domaine, hors de l'écran comme hors du dépôt : « ce
 * contenu peut-il être publié ? », « cette couverture est-elle acceptable ? »
 * doivent répondre pareil quel que soit le bouton qui pose la question, et
 * demain quel que soit l'appel réseau qui la pose. Une règle écrite deux fois
 * finit toujours par diverger.
 */

/* ------------------------------------------------------------------ */
/* Typologie fermée                                                    */
/* ------------------------------------------------------------------ */

/**
 * Les sept types du cahier §8, dans l'ordre où le sélecteur les présente.
 *
 * La liste est une donnée du domaine, pas une décoration de formulaire : un
 * type inconnu rendrait tout rendu public imprévisible. Le type est figé après
 * création — il décide de la forme publique et, demain, du schéma de
 * `metadata`.
 */
export const TYPES_CONTENU = [
  "PRESENTATION",
  "SERVICE",
  "ARTICLE",
  "GALERIE",
  "RICH_TEXT",
  "FAQ",
  "TEMOIGNAGE",
] as const;

export type TypeContenu = (typeof TYPES_CONTENU)[number];

/** Nom affiché du type : l'opérateur lit un mot, jamais une clé technique. */
export const LIBELLES_TYPE_CONTENU: Record<TypeContenu, string> = {
  PRESENTATION: "Présentation",
  SERVICE: "Service",
  ARTICLE: "Article",
  GALERIE: "Galerie",
  RICH_TEXT: "Texte riche",
  FAQ: "Questions fréquentes",
  TEMOIGNAGE: "Témoignage",
};

/** Ce que le type implique, en une phrase, sous le sélecteur de création. */
export const DESCRIPTIONS_TYPE_CONTENU: Record<TypeContenu, string> = {
  PRESENTATION: "Une page de présentation d'un métier, d'une section ou d'une offre.",
  SERVICE: "Une prestation proposée : ce qu'elle couvre, pour qui, comment.",
  ARTICLE: "Un texte éditorial daté : actualité, méthode, retour d'expérience.",
  GALERIE: "Une sélection d'images commentées autour d'un même sujet.",
  RICH_TEXT: "Un texte long structuré, sans forme publique imposée.",
  FAQ: "Des questions fréquentes et leurs réponses.",
  TEMOIGNAGE: "La parole d'un client, publiée avec son accord.",
};

/* ------------------------------------------------------------------ */
/* Longueurs admises                                                   */
/* ------------------------------------------------------------------ */

export const LONGUEUR_TITRE_CONTENU_MAX = 160;
export const LONGUEUR_SLUG_CONTENU_MAX = 80;
export const LONGUEUR_EXTRAIT_MAX = 320;
export const LONGUEUR_CONTENU_MAX = 20000;
export const LONGUEUR_SEO_TITRE_MAX = 60;
export const LONGUEUR_SEO_DESCRIPTION_MAX = 160;

/* ------------------------------------------------------------------ */
/* Dérivations                                                         */
/* ------------------------------------------------------------------ */

/**
 * Adresse d'un contenu, dérivée de son titre.
 *
 * Elle est proposée, jamais imposée : le formulaire la laisse corriger. Le
 * service reste l'autorité sur l'unicité, que deux créations concurrentes
 * rendent impossible à garantir côté navigateur.
 */
export function slugDepuisTitre(titre: string): string {
  return slugifier(titre, LONGUEUR_SLUG_CONTENU_MAX);
}

/** Un slug tient-il dans une URL ? Le schéma de transport répond la même chose. */
function slugValide(slug: unknown): boolean {
  return typeof slug === "string" && schemaSlug.safeParse(slug).success;
}

/* ------------------------------------------------------------------ */
/* Couverture                                                          */
/* ------------------------------------------------------------------ */

/** Faits minimaux d'un média pour décider s'il peut servir de couverture. */
export type CibleCouverture = CibleImage;

/**
 * Motif de refus d'une couverture, dans la langue de l'écran.
 *
 * Une couverture est une image : un PDF ne s'affiche pas comme une vignette.
 * Le média doit être prêt — un fichier en cours de traitement n'a pas encore
 * d'aperçu fiable — et non archivé, puisqu'il n'est plus publiable.
 */
export function raisonRefusCouverture(media: CibleCouverture): string | null {
  return raisonRefusImage(media, "couverture");
}

/* ------------------------------------------------------------------ */
/* Validation d'une saisie                                             */
/* ------------------------------------------------------------------ */

/**
 * Champs d'une saisie, dans l'ordre où le formulaire les présente.
 *
 * Cet ordre est celui des raisons rendues : quand plusieurs champs sont
 * fautifs, on explique d'abord celui que l'opérateur rencontre en premier.
 * Le type n'y figure pas : il n'existe qu'à la création, et le formulaire
 * l'exige avant même de construire une saisie.
 */
export const CHAMPS_SAISIE_CONTENU = [
  "titre",
  "slug",
  "sectionId",
  "extrait",
  "contenu",
  "seoTitre",
  "seoDescription",
] as const;

export type ChampSaisieContenu = (typeof CHAMPS_SAISIE_CONTENU)[number];

/** Erreurs de saisie, champ par champ, dans la langue de l'écran. */
export function erreursSaisieContenu(
  saisie: SaisieContenu
): Partial<Record<ChampSaisieContenu, string>> {
  const erreurs: Partial<Record<ChampSaisieContenu, string>> = {};
  const titre = saisie.titre.trim();

  if (titre.length === 0) {
    erreurs.titre = "Renseignez un titre : c'est ce que le site public affichera.";
  } else if (titre.length > LONGUEUR_TITRE_CONTENU_MAX) {
    erreurs.titre = `Le titre ne peut pas dépasser ${LONGUEUR_TITRE_CONTENU_MAX} caractères.`;
  }

  if (!slugValide(saisie.slug)) {
    erreurs.slug =
      "Corrigez l'adresse : minuscules, chiffres et tirets simples (ex. plan-de-ferraillage).";
  }

  if (!schemaIdentifiant.safeParse(saisie.sectionId).success) {
    erreurs.sectionId = "Rattachez le contenu à une section : il n'existe pas hors d'elle.";
  }

  if (saisie.extrait !== null) {
    if (saisie.extrait.trim().length === 0) {
      erreurs.extrait = "L'extrait est vide : écrivez une phrase, ou effacez-le.";
    } else if (saisie.extrait.length > LONGUEUR_EXTRAIT_MAX) {
      erreurs.extrait = `L'extrait ne peut pas dépasser ${LONGUEUR_EXTRAIT_MAX} caractères.`;
    }
  }

  if (saisie.contenu !== null) {
    if (saisie.contenu.trim().length === 0) {
      erreurs.contenu = "Le contenu est vide : écrivez le texte, ou effacez-le.";
    } else if (saisie.contenu.length > LONGUEUR_CONTENU_MAX) {
      erreurs.contenu = `Le contenu ne peut pas dépasser ${LONGUEUR_CONTENU_MAX} caractères.`;
    }
  }

  if (saisie.seoTitre !== null) {
    if (saisie.seoTitre.trim().length === 0) {
      erreurs.seoTitre = "Le titre de référencement est vide : écrivez-le, ou effacez-le.";
    } else if (saisie.seoTitre.length > LONGUEUR_SEO_TITRE_MAX) {
      erreurs.seoTitre = `Le titre de référencement ne peut pas dépasser ${LONGUEUR_SEO_TITRE_MAX} caractères.`;
    }
  }

  if (saisie.seoDescription !== null) {
    if (saisie.seoDescription.trim().length === 0) {
      erreurs.seoDescription =
        "La description de référencement est vide : écrivez-la, ou effacez-la.";
    } else if (saisie.seoDescription.length > LONGUEUR_SEO_DESCRIPTION_MAX) {
      erreurs.seoDescription =
        `La description de référencement ne peut pas dépasser ${LONGUEUR_SEO_DESCRIPTION_MAX} caractères.`;
    }
  }

  return erreurs;
}

/**
 * Motif de refus d'une saisie, dans la langue de l'écran.
 *
 * Une seule raison à la fois : c'est la forme attendue par une réponse
 * d'erreur, et en afficher trois ferait croire qu'il suffit d'en corriger une.
 */
export function raisonRefusSaisieContenu(saisie: SaisieContenu): string | null {
  const erreurs = erreursSaisieContenu(saisie);
  for (const champ of CHAMPS_SAISIE_CONTENU) {
    const message = erreurs[champ];
    if (message) {
      return message;
    }
  }
  return null;
}

/* ------------------------------------------------------------------ */
/* Publication                                                         */
/* ------------------------------------------------------------------ */

/** Champs suffisants pour décider d'une publication. */
export interface CiblePublicationContenu {
  statut: string;
  titre: string;
  slug: string;
  sectionId: string;
}

/**
 * Motif de refus de publication, dans la langue de l'écran.
 *
 * Publier est un geste délibéré : le contenu ne doit pas être archivé, et doit
 * être nommé, adressé et rattaché. La date de publication n'est pas une
 * saisie — elle est posée par l'action, jamais par un formulaire.
 */
export function raisonRefusPublicationContenu(contenu: CiblePublicationContenu): string | null {
  if (contenu.statut === "ARCHIVE") {
    return "Ce contenu est archivé : il ne se publie plus.";
  }
  if (contenu.titre.trim().length === 0) {
    return "Renseignez un titre : un contenu publié sans titre n'a rien à afficher.";
  }
  if (!slugValide(contenu.slug)) {
    return "Corrigez le slug : minuscules, chiffres et tirets simples uniquement.";
  }
  if (!schemaIdentifiant.safeParse(contenu.sectionId).success) {
    return "Rattachez le contenu à une section : il n'a pas d'adresse publique sans elle.";
  }
  return null;
}

/** Vrai si le contenu remplit toutes les conditions de publication. */
export function peutPublierContenu(contenu: CiblePublicationContenu): boolean {
  return raisonRefusPublicationContenu(contenu) === null;
}

/* ------------------------------------------------------------------ */
/* Liste : filtrage et tri                                             */
/* ------------------------------------------------------------------ */

/**
 * Contenus visibles pour les filtres courants.
 *
 * L'ordre reçu est conservé : il vient du service (dernière modification
 * d'abord) et une table qui se réordonne à chaque frappe oblige l'opérateur à
 * relire toute la page. La catégorie est appliquée telle quelle : c'est la
 * lecture d'URL qui garantit qu'une catégorie sans section n'est jamais lue.
 */
export function filtrerContenus(
  contenus: readonly Contenu[],
  filtres: FiltresContenus
): Contenu[] {
  const terme = normaliserComparaison(filtres.recherche.trim());

  return contenus.filter((contenu) => {
    if (filtres.section !== null && contenu.sectionId !== filtres.section) {
      return false;
    }
    if (filtres.categorie !== null && contenu.categorieId !== filtres.categorie) {
      return false;
    }
    if (filtres.type !== null && contenu.type !== filtres.type) {
      return false;
    }
    if (filtres.statut !== null && contenu.statut !== filtres.statut) {
      return false;
    }
    if (terme.length === 0) {
      return true;
    }
    return [contenu.titre, contenu.extrait, contenu.slug].some(
      (champ) => champ !== null && normaliserComparaison(champ).includes(terme)
    );
  });
}

/**
 * Contenus triés : dernière modification d'abord, titre en départage.
 *
 * `ContentEntry` n'a pas de champ `ordre` (cahier §8) : il n'y a donc pas de
 * réordonnancement, et la liste se lit comme une file de travail.
 */
export function trierContenus(contenus: readonly Contenu[]): Contenu[] {
  return [...contenus].sort((gauche, droite) => {
    const parDate = droite.misAJourLe.localeCompare(gauche.misAJourLe);
    return parDate !== 0 ? parDate : gauche.titre.localeCompare(droite.titre, "fr");
  });
}
