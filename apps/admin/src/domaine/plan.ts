import { normaliserComparaison, slugifier } from "./texte";

import { schemaIdentifiant } from "@/schemas/base";

import type { StatutPublication } from "@/schemas/base";
import type { FiltresPlans, Plan, SaisiePlan } from "@/schemas/plan";

/**
 * Règles métier des plans du catalogue (cahier §20).
 *
 * Un plan est le produit vendu : sans référence, sans prix ou sans couverture,
 * il ne peut pas tenir la promesse du catalogue. Ces règles vivent hors de
 * l'écran et du magasin pour que le formulaire, la liste, le dépôt mock et le
 * futur service répondent pareil.
 */

/* ------------------------------------------------------------------ */
/* Limites éditoriales                                                 */
/* ------------------------------------------------------------------ */

/** La référence est l'identité technique : courte, dictable à voix haute. */
export const LONGUEUR_REFERENCE_PLAN_MIN = 2;
export const LONGUEUR_REFERENCE_PLAN_MAX = 40;
export const LONGUEUR_TITRE_PLAN_MAX = 160;
export const LONGUEUR_DESCRIPTION_PLAN_MAX = 20_000;
export const LONGUEUR_CARACTERISTIQUE_MAX = 80;

/** Une fiche technique reste une sélection : douze traits, pas une notice. */
export const CARACTERISTIQUES_MAX = 12;

/** Une galerie de plan reste une sélection d'images, comme un projet. */
export const GALERIE_MAX = 12;

/** `Decimal(12,0)` côté base : un prix FCFA ne dépasse pas douze chiffres. */
export const PRIX_FCFA_MAX = 999_999_999_999;

/** `Decimal(8,2)` côté base ; l'interface tient des superficies entières. */
export const SUPERFICIE_M2_MAX = 9_999_999;

export const NIVEAUX_MAX = 200;
export const PIECES_MAX = 1_000;

/* ------------------------------------------------------------------ */
/* Identité technique                                                  */
/* ------------------------------------------------------------------ */

/** Motif de référence : majuscules, chiffres et tirets simples, comme le site. */
const MOTIF_REFERENCE = /^[A-Z0-9]+(?:-[A-Z0-9]+)*$/;

/**
 * Référence proposée depuis le titre : majuscules, sans accents, tirets simples.
 *
 * Elle est proposée, jamais imposée — le formulaire la laisse corriger — et
 * figée après création : la route publique du site est construite dessus, la
 * renommer casserait des liens déjà partagés.
 */
export function referenceDepuisTitre(titre: string): string {
  return slugifier(titre, LONGUEUR_REFERENCE_PLAN_MAX).toLocaleUpperCase("fr-FR");
}

/** Vérifie le format d'une référence, sans expliquer : pour les gardes internes. */
export function referenceValide(reference: unknown): boolean {
  return (
    typeof reference === "string" &&
    reference.length >= LONGUEUR_REFERENCE_PLAN_MIN &&
    reference.length <= LONGUEUR_REFERENCE_PLAN_MAX &&
    MOTIF_REFERENCE.test(reference)
  );
}

/** Motif de refus d'une référence, dans la langue de l'écran. */
export function raisonRefusReference(reference: string): string | null {
  if (!referenceValide(reference)) {
    return (
      "Référence invalide : majuscules, chiffres et tirets simples, " +
      `de ${LONGUEUR_REFERENCE_PLAN_MIN} à ${LONGUEUR_REFERENCE_PLAN_MAX} caractères, ` +
      "sans séparateur en tête ni en fin."
    );
  }
  return null;
}

/* ------------------------------------------------------------------ */
/* Types de bâtiment                                                   */
/* ------------------------------------------------------------------ */

/**
 * Liste fermée des types de volume, identique à celle du site public.
 *
 * La déclaration est volontairement dupliquée : les garde-fous interdisent à
 * l'admin d'importer du code de la vitrine, et cette liste est stable par
 * conception — l'ajout d'un type est une décision de produit, pas de saisie.
 */
export const TYPES_BATIMENT = ["villa", "immeuble", "duplex", "terrain"] as const;

export type TypeBatiment = (typeof TYPES_BATIMENT)[number];

export const LIBELLES_TYPES_BATIMENT: Record<TypeBatiment, string> = {
  villa: "Villa",
  immeuble: "Immeuble",
  duplex: "Duplex",
  terrain: "Terrain",
};

/* ------------------------------------------------------------------ */
/* Validation d'une saisie                                             */
/* ------------------------------------------------------------------ */

/**
 * Champs d'une saisie, dans l'ordre où le formulaire les présente.
 *
 * La référence n'y figure pas : elle n'existe qu'à la création, et sa règle
 * propre (`raisonRefusReference`) vit à part, comme le code des sections.
 */
export const CHAMPS_SAISIE_PLAN = [
  "titre",
  "typeBatiment",
  "prixFcfa",
  "superficieM2",
  "nbNiveaux",
  "nbChambres",
  "nbSallesDeBain",
  "description",
  "caracteristiques",
  "couvertureMediaId",
  "fichierMediaId",
  "galerie",
] as const;

export type ChampSaisiePlan = (typeof CHAMPS_SAISIE_PLAN)[number];

/** Erreurs de saisie, champ par champ, dans la langue de l'écran. */
export type ErreursSaisiePlan = Partial<Record<ChampSaisiePlan, string>>;

function entierValide(valeur: number, maximum: number): boolean {
  return Number.isInteger(valeur) && valeur >= 0 && valeur <= maximum;
}

export function erreursSaisiePlan(saisie: SaisiePlan): ErreursSaisiePlan {
  const erreurs: ErreursSaisiePlan = {};
  const titre = saisie.titre.trim();

  if (titre.length === 0) {
    erreurs.titre = "Renseignez un titre : c'est ce que la carte du catalogue affichera.";
  } else if (titre.length > LONGUEUR_TITRE_PLAN_MAX) {
    erreurs.titre = `Le titre ne peut pas dépasser ${LONGUEUR_TITRE_PLAN_MAX} caractères.`;
  }

  if (!TYPES_BATIMENT.includes(saisie.typeBatiment)) {
    erreurs.typeBatiment = "Choisissez un type de bâtiment : la carte doit dire ce qu'elle vend.";
  }

  if (!entierValide(saisie.prixFcfa, PRIX_FCFA_MAX)) {
    erreurs.prixFcfa =
      `Renseignez un prix en FCFA : un nombre entier entre 0 et ${PRIX_FCFA_MAX}.`;
  }

  if (saisie.superficieM2 !== null && !entierValide(saisie.superficieM2, SUPERFICIE_M2_MAX)) {
    erreurs.superficieM2 = "La superficie doit être un nombre entier positif.";
  }

  if (saisie.nbNiveaux !== null && !entierValide(saisie.nbNiveaux, NIVEAUX_MAX)) {
    erreurs.nbNiveaux = "Le nombre de niveaux doit être un entier positif.";
  }

  if (saisie.nbChambres !== null && !entierValide(saisie.nbChambres, PIECES_MAX)) {
    erreurs.nbChambres = "Le nombre de chambres doit être un entier positif.";
  }

  if (saisie.nbSallesDeBain !== null && !entierValide(saisie.nbSallesDeBain, PIECES_MAX)) {
    erreurs.nbSallesDeBain = "Le nombre de salles de bain doit être un entier positif.";
  }

  if (saisie.description !== null) {
    if (saisie.description.trim().length === 0) {
      erreurs.description = "La description est vide : écrivez-la, ou effacez-la.";
    } else if (saisie.description.length > LONGUEUR_DESCRIPTION_PLAN_MAX) {
      erreurs.description =
        `La description ne peut pas dépasser ${LONGUEUR_DESCRIPTION_PLAN_MAX} caractères.`;
    }
  }

  if (saisie.caracteristiques.length > CARACTERISTIQUES_MAX) {
    erreurs.caracteristiques = `Les caractéristiques ne peuvent pas dépasser ${CARACTERISTIQUES_MAX} lignes.`;
  } else if (
    saisie.caracteristiques.some(
      (ligne) => ligne.trim().length === 0 || ligne.length > LONGUEUR_CARACTERISTIQUE_MAX
    )
  ) {
    erreurs.caracteristiques =
      `Chaque caractéristique compte de 1 à ${LONGUEUR_CARACTERISTIQUE_MAX} caractères.`;
  } else if (
    new Set(saisie.caracteristiques.map(normaliserComparaison)).size !==
    saisie.caracteristiques.length
  ) {
    erreurs.caracteristiques = "Une caractéristique ne peut pas figurer deux fois.";
  }

  if (saisie.couvertureMediaId !== null && !schemaIdentifiant.safeParse(saisie.couvertureMediaId).success) {
    erreurs.couvertureMediaId = "La couverture choisie est invalide.";
  }

  if (saisie.fichierMediaId !== null && !schemaIdentifiant.safeParse(saisie.fichierMediaId).success) {
    erreurs.fichierMediaId = "Le fichier complet choisi est invalide.";
  }

  if (saisie.galerie.length > GALERIE_MAX) {
    erreurs.galerie = `La galerie ne peut pas dépasser ${GALERIE_MAX} images.`;
  } else if (new Set(saisie.galerie).size !== saisie.galerie.length) {
    erreurs.galerie = "Une image ne peut pas figurer deux fois dans la galerie.";
  } else if (
    saisie.couvertureMediaId !== null &&
    saisie.galerie.includes(saisie.couvertureMediaId)
  ) {
    erreurs.galerie = "La couverture ne peut pas figurer aussi dans la galerie.";
  } else if (saisie.galerie.some((id) => !schemaIdentifiant.safeParse(id).success)) {
    erreurs.galerie = "La galerie contient une image invalide.";
  }

  return erreurs;
}

/**
 * Motif de refus d'une saisie, dans la langue de l'écran.
 *
 * Une seule raison à la fois : c'est la forme attendue par une réponse
 * d'erreur, et en afficher trois ferait croire qu'il suffit d'en corriger une.
 */
export function raisonRefusSaisiePlan(saisie: SaisiePlan): string | null {
  const erreurs = erreursSaisiePlan(saisie);
  for (const champ of CHAMPS_SAISIE_PLAN) {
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

/** Faits minimaux pour décider si un plan peut paraître au catalogue. */
export interface CiblePublicationPlan {
  statut: StatutPublication;
  titre: string;
  typeBatiment: TypeBatiment;
  prixFcfa: number;
  couvertureMediaId: string | null;
}

/**
 * Motif de refus de publication, ou `null` si le plan est publiable.
 *
 * Le cahier §20 fixe la règle : données minimales valides, image valide, prix
 * valide. La couverture est exigée ici, pas à l'enregistrement : un brouillon
 * peut attendre sa photo, une carte du catalogue ne peut pas se vendre sans
 * image ni prix.
 */
export function raisonRefusPublicationPlan(plan: CiblePublicationPlan): string | null {
  if (plan.statut === "ARCHIVE") {
    return "Ce plan est archivé : il ne peut plus être publié.";
  }

  if (plan.titre.trim().length === 0) {
    return "Renseignez un titre : la carte du catalogue ne peut pas être anonyme.";
  }

  if (!TYPES_BATIMENT.includes(plan.typeBatiment)) {
    return "Choisissez un type de bâtiment avant de publier.";
  }

  if (!entierValide(plan.prixFcfa, PRIX_FCFA_MAX)) {
    return "Renseignez un prix en FCFA valide avant de publier.";
  }

  if (plan.couvertureMediaId === null) {
    return "Choisissez une couverture : la carte du catalogue ne peut pas s'afficher sans image.";
  }

  return null;
}

/* ------------------------------------------------------------------ */
/* Filtrage et tri                                                     */
/* ------------------------------------------------------------------ */

/**
 * Filtre la liste, sans réordonner.
 *
 * La recherche ignore accents et casse sur les trois textes que l'opérateur a
 * sous les yeux : référence, titre et description. La référence est volontaire
 * dans le périmètre : c'est l'identifiant que l'opérateur recopie d'un devis.
 */
export function filtrerPlans(plans: readonly Plan[], filtres: FiltresPlans): Plan[] {
  const recherche = normaliserComparaison(filtres.recherche.trim());

  return plans.filter((plan) => {
    if (filtres.type !== null && plan.typeBatiment !== filtres.type) {
      return false;
    }
    if (filtres.statut !== null && plan.statut !== filtres.statut) {
      return false;
    }
    if (recherche.length === 0) {
      return true;
    }

    return [plan.reference, plan.titre, plan.description ?? ""].some((texte) =>
      normaliserComparaison(texte).includes(recherche)
    );
  });
}

/**
 * Trie la file de travail : dernière écriture d'abord, titre en départage.
 *
 * Un plan ne se classe pas à la main comme une section : le catalogue se
 * travaille par ordre de modification. Un tri stable évite à l'opérateur de
 * relire la file à chaque visite.
 */
export function trierPlans(plans: readonly Plan[]): Plan[] {
  return [...plans].sort((a, b) => {
    const difference = Date.parse(b.misAJourLe) - Date.parse(a.misAJourLe);
    return difference !== 0 ? difference : a.titre.localeCompare(b.titre, "fr");
  });
}
