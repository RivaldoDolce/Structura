import { schemaIdentifiant, schemaSlug } from "@/schemas/base";

import { normaliserComparaison, slugifier } from "./texte";

import type { StatutPublication } from "@/schemas/base";
import type { FiltresProjets, ProjetPortfolio, SaisieProjetPortfolio } from "@/schemas/portfolio";

/**
 * Règles métier du portfolio (cahier §10.1 et §23).
 *
 * Une réalisation est une carte avant d'être une ligne de base : sans
 * couverture, sans lieu ou sans résumé, elle ne peut pas tenir la promesse
 * visuelle du site. Ces règles vivent hors de l'écran et du magasin pour que le
 * formulaire, la liste, le dépôt mock et le futur service répondent pareil.
 */

/* ------------------------------------------------------------------ */
/* Limites éditoriales                                                 */
/* ------------------------------------------------------------------ */

export const LONGUEUR_TITRE_PROJET_MAX = 160;
export const LONGUEUR_SLUG_PROJET_MAX = 80;
export const LONGUEUR_RESUME_PROJET_MAX = 320;
export const LONGUEUR_DESCRIPTION_PROJET_MAX = 20_000;
export const LONGUEUR_LOCALISATION_MAX = 160;
export const LONGUEUR_SURFACE_MAX = 40;

/** Une galerie de projet reste une sélection : douze images, pas un album. */
export const GALERIE_MAX = 12;

/** Un projet raconte un travail ; huit contenus associés suffisent à l'éclairer. */
export const CONTENUS_ASSOCIES_MAX = 8;

export const ANNEE_MIN = 1900;
export const ANNEE_MAX = 2100;

/* ------------------------------------------------------------------ */
/* Identité                                                            */
/* ------------------------------------------------------------------ */

/**
 * Adresse d'un projet, dérivée de son titre.
 *
 * Elle est proposée, jamais imposée : le formulaire la laisse corriger. Le
 * service reste l'autorité sur l'unicité, que deux créations concurrentes
 * rendent impossible à garantir côté navigateur.
 */
export function slugDepuisTitreProjet(titre: string): string {
  return slugifier(titre, LONGUEUR_SLUG_PROJET_MAX);
}

function slugValide(slug: unknown): boolean {
  return (
    typeof slug === "string" &&
    slug.length <= LONGUEUR_SLUG_PROJET_MAX &&
    schemaSlug.safeParse(slug).success
  );
}

/* ------------------------------------------------------------------ */
/* Validation d'une saisie                                             */
/* ------------------------------------------------------------------ */

/**
 * Champs d'une saisie, dans l'ordre où le formulaire les présente.
 *
 * Cet ordre est celui des raisons rendues : quand plusieurs champs sont
 * fautifs, on explique d'abord celui que l'opérateur rencontre en premier.
 */
export const CHAMPS_SAISIE_PROJET = [
  "titre",
  "slug",
  "resume",
  "description",
  "sectionId",
  "categorieId",
  "localisation",
  "annee",
  "surface",
  "couvertureMediaId",
  "galerie",
  "contenusAssocies",
] as const;

export type ChampSaisieProjet = (typeof CHAMPS_SAISIE_PROJET)[number];

/** Erreurs de saisie, champ par champ, dans la langue de l'écran. */
export type ErreursSaisieProjet = Partial<Record<ChampSaisieProjet, string>>;

export function erreursSaisieProjet(saisie: SaisieProjetPortfolio): ErreursSaisieProjet {
  const erreurs: ErreursSaisieProjet = {};
  const titre = saisie.titre.trim();

  if (titre.length === 0) {
    erreurs.titre = "Renseignez un titre : c'est ce que la carte publique affichera.";
  } else if (titre.length > LONGUEUR_TITRE_PROJET_MAX) {
    erreurs.titre = `Le titre ne peut pas dépasser ${LONGUEUR_TITRE_PROJET_MAX} caractères.`;
  }

  if (!slugValide(saisie.slug)) {
    erreurs.slug =
      "Corrigez l'adresse : minuscules, chiffres et tirets simples (ex. villa-bastos).";
  }

  const resume = saisie.resume.trim();
  if (resume.length === 0) {
    erreurs.resume = "Renseignez un résumé : c'est le texte de la carte publique.";
  } else if (resume.length > LONGUEUR_RESUME_PROJET_MAX) {
    erreurs.resume = `Le résumé ne peut pas dépasser ${LONGUEUR_RESUME_PROJET_MAX} caractères.`;
  }

  if (saisie.description !== null) {
    if (saisie.description.trim().length === 0) {
      erreurs.description = "La description est vide : écrivez-la, ou effacez-la.";
    } else if (saisie.description.length > LONGUEUR_DESCRIPTION_PROJET_MAX) {
      erreurs.description =
        `La description ne peut pas dépasser ${LONGUEUR_DESCRIPTION_PROJET_MAX} caractères.`;
    }
  }

  const localisation = saisie.localisation.trim();
  if (localisation.length === 0) {
    erreurs.localisation =
      "Renseignez une localisation : la carte publique doit dire où se trouve le projet.";
  } else if (localisation.length > LONGUEUR_LOCALISATION_MAX) {
    erreurs.localisation =
      `La localisation ne peut pas dépasser ${LONGUEUR_LOCALISATION_MAX} caractères.`;
  }

  if (saisie.annee !== null) {
    if (!Number.isInteger(saisie.annee)) {
      erreurs.annee = "L'année doit être un nombre entier.";
    } else if (saisie.annee < ANNEE_MIN || saisie.annee > ANNEE_MAX) {
      erreurs.annee = `L'année doit être comprise entre ${ANNEE_MIN} et ${ANNEE_MAX}.`;
    }
  }

  if (saisie.surface !== null) {
    if (saisie.surface.trim().length === 0) {
      erreurs.surface = "La surface est vide : écrivez-la, ou effacez-la.";
    } else if (saisie.surface.length > LONGUEUR_SURFACE_MAX) {
      erreurs.surface = `La surface ne peut pas dépasser ${LONGUEUR_SURFACE_MAX} caractères.`;
    }
  }

  if (!schemaIdentifiant.safeParse(saisie.sectionId).success) {
    erreurs.sectionId = "Rattachez le projet à une section : il n'existe pas hors d'elle.";
  }

  if (
    saisie.categorieId !== null &&
    !schemaIdentifiant.safeParse(saisie.categorieId).success
  ) {
    erreurs.categorieId = "La catégorie choisie est invalide.";
  }

  if (
    saisie.couvertureMediaId !== null &&
    !schemaIdentifiant.safeParse(saisie.couvertureMediaId).success
  ) {
    erreurs.couvertureMediaId = "La couverture choisie est invalide.";
  }

  if (saisie.galerie.length > GALERIE_MAX) {
    erreurs.galerie = `La galerie ne peut pas dépasser ${GALERIE_MAX} images.`;
  } else if (new Set(saisie.galerie).size !== saisie.galerie.length) {
    erreurs.galerie = "Une image ne peut pas figurer plusieurs fois dans la galerie.";
  } else if (
    saisie.couvertureMediaId !== null &&
    saisie.galerie.includes(saisie.couvertureMediaId)
  ) {
    erreurs.galerie = "La couverture ne peut pas figurer aussi dans la galerie.";
  } else if (saisie.galerie.some((id) => !schemaIdentifiant.safeParse(id).success)) {
    erreurs.galerie = "La galerie contient une image invalide.";
  }

  if (saisie.contenusAssocies.length > CONTENUS_ASSOCIES_MAX) {
    erreurs.contenusAssocies =
      `Les contenus associés ne peuvent pas dépasser ${CONTENUS_ASSOCIES_MAX}.`;
  } else if (new Set(saisie.contenusAssocies).size !== saisie.contenusAssocies.length) {
    erreurs.contenusAssocies = "Un contenu ne peut pas être associé plusieurs fois.";
  } else if (
    saisie.contenusAssocies.some((id) => !schemaIdentifiant.safeParse(id).success)
  ) {
    erreurs.contenusAssocies = "Un contenu associé est invalide.";
  }

  return erreurs;
}

/**
 * Motif de refus d'une saisie, dans la langue de l'écran.
 *
 * Une seule raison à la fois : c'est la forme attendue par une réponse
 * d'erreur, et en afficher trois ferait croire qu'il suffit d'en corriger une.
 */
export function raisonRefusSaisieProjet(saisie: SaisieProjetPortfolio): string | null {
  const erreurs = erreursSaisieProjet(saisie);
  for (const champ of CHAMPS_SAISIE_PROJET) {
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

/** Faits minimaux pour décider si un projet peut paraître sur le site. */
export interface CiblePublicationProjet {
  statut: StatutPublication;
  titre: string;
  slug: string;
  sectionId: string;
  resume: string;
  localisation: string;
  couvertureMediaId: string | null;
}

/**
 * Motif de refus de publication, ou `null` si le projet est publiable.
 *
 * La couverture est exigée ici, pas à l'enregistrement : un brouillon peut
 * attendre son image, une carte publique ne peut pas s'en passer. Le lieu et le
 * résumé sont les deux textes que la carte montre avant le clic.
 */
export function raisonRefusPublicationProjet(projet: CiblePublicationProjet): string | null {
  if (projet.statut === "ARCHIVE") {
    return "Ce projet est archivé : il ne peut plus être publié.";
  }

  if (projet.titre.trim().length === 0) {
    return "Renseignez un titre : la carte publique ne peut pas être anonyme.";
  }

  if (!slugValide(projet.slug)) {
    return "Renseignez une adresse (slug) valide avant de publier.";
  }

  if (!schemaIdentifiant.safeParse(projet.sectionId).success) {
    return "Rattachez le projet à une section avant de publier.";
  }

  if (projet.resume.trim().length === 0) {
    return "Renseignez un résumé : c'est le texte de la carte publique.";
  }

  if (projet.localisation.trim().length === 0) {
    return "Renseignez une localisation : la carte publique doit dire où.";
  }

  if (projet.couvertureMediaId === null) {
    return "Choisissez une couverture : la carte du portfolio ne peut pas s'afficher sans image.";
  }

  return null;
}

/* ------------------------------------------------------------------ */
/* Filtrage et tri                                                     */
/* ------------------------------------------------------------------ */

/**
 * Filtre la liste, sans réordonner.
 *
 * La recherche ignore accents et casse sur les quatre textes que l'opérateur a
 * sous les yeux : titre, résumé, lieu et adresse. Les filtres de rattachement
 * sont exacts ; la cascade section → catégorie est appliquée à la lecture de
 * l'URL, pas ici.
 */
export function filtrerProjets(
  projets: readonly ProjetPortfolio[],
  filtres: FiltresProjets
): ProjetPortfolio[] {
  const recherche = normaliserComparaison(filtres.recherche.trim());

  return projets.filter((projet) => {
    if (filtres.section !== null && projet.sectionId !== filtres.section) {
      return false;
    }
    if (filtres.categorie !== null && projet.categorieId !== filtres.categorie) {
      return false;
    }
    if (filtres.statut !== null && projet.statut !== filtres.statut) {
      return false;
    }
    if (recherche.length === 0) {
      return true;
    }

    return [projet.titre, projet.resume, projet.localisation, projet.slug].some((texte) =>
      normaliserComparaison(texte).includes(recherche)
    );
  });
}

/**
 * Trie la file de travail : dernière écriture d'abord, titre en départage.
 *
 * Le portfolio n'a pas de champ `ordre` : une réalisation ne se classe pas
 * comme une catégorie, elle se travaille. Le tri est donc éditorial, pas
 * manuel.
 */
export function trierProjets(projets: readonly ProjetPortfolio[]): ProjetPortfolio[] {
  return [...projets].sort((a, b) => {
    const difference = Date.parse(b.misAJourLe) - Date.parse(a.misAJourLe);
    return difference !== 0 ? difference : a.titre.localeCompare(b.titre, "fr");
  });
}
