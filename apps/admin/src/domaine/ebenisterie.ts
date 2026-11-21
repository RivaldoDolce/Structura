import { normaliserComparaison, slugifier } from "./texte";

import { schemaIdentifiant } from "@/schemas/base";

import type { StatutPublication } from "@/schemas/base";
import type { FiltresProduits, ProduitEbenisterie, SaisieProduit } from "@/schemas/ebenisterie";

/**
 * Règles métier de l'ébénisterie (cahier §21).
 *
 * Un produit du catalogue vendu : sans essence, sans prix ou sans couverture,
 * il ne peut pas tenir la promesse visuelle de la vitrine. Ces règles vivent
 * hors de l'écran et du magasin pour que le formulaire, la liste, le dépôt
 * mock et le futur service répondent pareil.
 */

/* ------------------------------------------------------------------ */
/* Limites éditoriales                                                 */
/* ------------------------------------------------------------------ */

export const LONGUEUR_REFERENCE_PRODUIT_MIN = 2;
export const LONGUEUR_REFERENCE_PRODUIT_MAX = 40;
export const LONGUEUR_NOM_PRODUIT_MAX = 120;
export const LONGUEUR_DESCRIPTION_PRODUIT_MAX = 20_000;
export const LONGUEUR_OPTION_MAX = 60;

/** Les options restent une sélection : dix lignes, pas une notice. */
export const CARACTERISTIQUES_MAX = 10;

/** Une galerie produit reste une sélection d'images. */
export const GALERIE_MAX = 8;

/** `Decimal(12,0)` côté base : un prix FCFA ne dépasse pas douze chiffres. */
export const PRIX_FCFA_MAX = 999_999_999_999;

/** Bornes des dimensions en centimètres : un meuble, pas un gratte-ciel. */
export const DIMENSION_CM_MAX = 400;

/* ------------------------------------------------------------------ */
/* Identité technique                                                  */
/* ------------------------------------------------------------------ */

/** Motif de référence : majuscules, chiffres et tirets simples, comme les plans. */
const MOTIF_REFERENCE = /^[A-Z0-9]+(?:-[A-Z0-9]+)*$/;

/**
 * Référence proposée depuis le nom : majuscules, sans accents, tirets simples.
 *
 * Proposée, jamais imposée — le formulaire la laisse corriger — et figée
 * après création : le service la déclarera unique, et les commandes y
 * pointeront.
 */
export function referenceDepuisNom(nom: string): string {
  return slugifier(nom, LONGUEUR_REFERENCE_PRODUIT_MAX).toLocaleUpperCase("fr-FR");
}

function referenceValide(reference: unknown): boolean {
  return (
    typeof reference === "string" &&
    reference.length >= LONGUEUR_REFERENCE_PRODUIT_MIN &&
    reference.length <= LONGUEUR_REFERENCE_PRODUIT_MAX &&
    MOTIF_REFERENCE.test(reference)
  );
}

/** Motif de refus d'une référence, dans la langue de l'écran. */
export function raisonRefusReferenceProduit(reference: string): string | null {
  if (!referenceValide(reference)) {
    return (
      "Référence invalide : majuscules, chiffres et tirets simples, " +
      `de ${LONGUEUR_REFERENCE_PRODUIT_MIN} à ${LONGUEUR_REFERENCE_PRODUIT_MAX} caractères, ` +
      "sans séparateur en tête ni en fin."
    );
  }
  return null;
}

/* ------------------------------------------------------------------ */
/* Essences de bois                                                    */
/* ------------------------------------------------------------------ */

/**
 * Liste fermée des essences de l'atelier, identique à celle du site public.
 *
 * La déclaration est volontairement dupliquée : les garde-fous interdisent à
 * l'admin d'importer du code de la vitrine, et cette liste est stable par
 * conception — l'ajout d'une essence est une décision de produit, pas une
 * saisie libre.
 */
export const ESSENCES_BOIS = ["padouk", "iroko", "bubinga", "ebene", "ayous"] as const;

export type EssenceBois = (typeof ESSENCES_BOIS)[number];

export const LIBELLES_ESSENCES: Record<EssenceBois, string> = {
  padouk: "Padouk",
  iroko: "Iroko",
  bubinga: "Bubinga",
  ebene: "Ébène",
  ayous: "Ayous",
};

/* ------------------------------------------------------------------ */
/* Validation d'une saisie                                             */
/* ------------------------------------------------------------------ */

/**
 * Champs d'une saisie, dans l'ordre où le formulaire les présente.
 * La référence n'y figure pas : elle n'existe qu'à la création, validée par
 * sa règle propre (`raisonRefusReferenceProduit`), comme pour les plans.
 */
export const CHAMPS_SAISIE_PRODUIT = [
  "nom",
  "essenceBois",
  "prixFcfa",
  "longueurCm",
  "largeurCm",
  "hauteurCm",
  "description",
  "options",
  "couvertureMediaId",
  "galerie",
] as const;

export type ChampSaisieProduit = (typeof CHAMPS_SAISIE_PRODUIT)[number];

/** Erreurs de saisie, champ par champ, dans la langue de l'écran. */
export type ErreursSaisieProduit = Partial<Record<ChampSaisieProduit, string>>;

function entierValide(valeur: number, maximum: number): boolean {
  return Number.isInteger(valeur) && valeur >= 0 && valeur <= maximum;
}

export function erreursSaisieProduit(saisie: SaisieProduit): ErreursSaisieProduit {
  const erreurs: ErreursSaisieProduit = {};
  const nom = saisie.nom.trim();

  if (nom.length === 0) {
    erreurs.nom = "Renseignez un nom : c'est ce que la fiche produit affichera.";
  } else if (nom.length > LONGUEUR_NOM_PRODUIT_MAX) {
    erreurs.nom = `Le nom ne peut pas dépasser ${LONGUEUR_NOM_PRODUIT_MAX} caractères.`;
  }

  if (!ESSENCES_BOIS.includes(saisie.essenceBois)) {
    erreurs.essenceBois = "Choisissez une essence : la fiche doit dire de quel bois elle parle.";
  }

  if (!entierValide(saisie.prixFcfa, PRIX_FCFA_MAX)) {
    erreurs.prixFcfa = `Renseignez un prix de base en FCFA : un nombre entier entre 0 et ${PRIX_FCFA_MAX}.`;
  }

  for (const champ of ["longueurCm", "largeurCm", "hauteurCm"] as const) {
    const valeur = saisie[champ];
    if (valeur !== null && !entierValide(valeur, DIMENSION_CM_MAX)) {
      erreurs[champ] = "La dimension doit être un entier positif, en centimètres.";
    }
  }

  if (saisie.description !== null) {
    if (saisie.description.trim().length === 0) {
      erreurs.description = "La description est vide : écrivez-la, ou effacez-la.";
    } else if (saisie.description.length > LONGUEUR_DESCRIPTION_PRODUIT_MAX) {
      erreurs.description =
        `La description ne peut pas dépasser ${LONGUEUR_DESCRIPTION_PRODUIT_MAX} caractères.`;
    }
  }

  if (saisie.options.length > CARACTERISTIQUES_MAX) {
    erreurs.options = `Les options ne peuvent pas dépasser ${CARACTERISTIQUES_MAX} lignes.`;
  } else if (
    saisie.options.some(
      (ligne) => ligne.trim().length === 0 || ligne.length > LONGUEUR_OPTION_MAX
    )
  ) {
    erreurs.options = `Chaque option compte de 1 à ${LONGUEUR_OPTION_MAX} caractères.`;
  } else if (
    new Set(saisie.options.map(normaliserComparaison)).size !== saisie.options.length
  ) {
    erreurs.options = "Une option ne peut pas figurer deux fois.";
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
 * Une seule raison à la fois : c'est la forme attendue par une réponse
 * d'erreur, et en afficher trois ferait croire qu'il suffit d'en corriger une.
 */
export function raisonRefusSaisieProduit(saisie: SaisieProduit): string | null {
  const erreurs = erreursSaisieProduit(saisie);
  for (const champ of CHAMPS_SAISIE_PRODUIT) {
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

/** Faits minimaux pour décider si un produit peut paraître au catalogue. */
export interface CiblePublicationProduit {
  statut: StatutPublication;
  nom: string;
  essenceBois: EssenceBois;
  prixFcfa: number;
  couvertureMediaId: string | null;
}

/**
 * Motif de refus de publication, ou `null` si le produit est publiable.
 * La couverture est exigée ici, pas à l'enregistrement : un brouillon peut
 * attendre sa photo, une fiche vendue ne peut pas se montrer sans image.
 */
export function raisonRefusPublicationProduit(
  produit: CiblePublicationProduit
): string | null {
  if (produit.statut === "ARCHIVE") {
    return "Ce produit est archivé : il ne peut plus être publié.";
  }

  if (produit.nom.trim().length === 0) {
    return "Renseignez un nom : la fiche produit ne peut pas être anonyme.";
  }

  if (!ESSENCES_BOIS.includes(produit.essenceBois)) {
    return "Choisissez une essence avant de publier.";
  }

  if (!entierValide(produit.prixFcfa, PRIX_FCFA_MAX)) {
    return "Renseignez un prix de base en FCFA valide avant de publier.";
  }

  if (produit.couvertureMediaId === null) {
    return "Choisissez une couverture : la fiche produit ne peut pas s'afficher sans image.";
  }

  return null;
}

/* ------------------------------------------------------------------ */
/* Filtrage et tri                                                     */
/* ------------------------------------------------------------------ */

/**
 * Filtre la liste, sans réordonner.
 * La recherche ignore accents et casse sur référence, nom et description ;
 * l'essence et le statut sont exacts.
 */
export function filtrerProduits(
  produits: readonly ProduitEbenisterie[],
  filtres: FiltresProduits
): ProduitEbenisterie[] {
  const recherche = normaliserComparaison(filtres.recherche.trim());

  return produits.filter((produit) => {
    if (filtres.essence !== null && produit.essenceBois !== filtres.essence) {
      return false;
    }
    if (filtres.statut !== null && produit.statut !== filtres.statut) {
      return false;
    }
    if (recherche.length === 0) {
      return true;
    }

    return [produit.reference, produit.nom, produit.description ?? ""].some((texte) =>
      normaliserComparaison(texte).includes(recherche)
    );
  });
}

/**
 * Trie la file de travail : dernière écriture d'abord, nom en départage.
 * Même règle que les plans : le catalogue se travaille par ordre de
 * modification, pas d'ordre manuel.
 */
export function trierProduits(
  produits: readonly ProduitEbenisterie[]
): ProduitEbenisterie[] {
  return [...produits].sort((a, b) => {
    const difference = Date.parse(b.misAJourLe) - Date.parse(a.misAJourLe);
    return difference !== 0 ? difference : a.nom.localeCompare(b.nom, "fr");
  });
}
