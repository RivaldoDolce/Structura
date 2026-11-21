import { normaliserComparaison, slugifier } from "./texte";

import { schemaIdentifiant } from "@/schemas/base";

import type { StatutPublication } from "@/schemas/base";
import type {
  BienImmobilier,
  FiltresBiens,
  SaisieBien,
} from "@/schemas/immobilier";

export const LONGUEUR_REFERENCE_BIEN_MIN = 2;
export const LONGUEUR_REFERENCE_BIEN_MAX = 40;
export const LONGUEUR_TITRE_BIEN_MAX = 160;
export const LONGUEUR_LOCALISATION_BIEN_MAX = 120;
export const LONGUEUR_QUARTIER_BIEN_MAX = 80;
export const LONGUEUR_DESCRIPTION_BIEN_MAX = 20_000;

export const PRIX_FCFA_MAX = 999_999_999_999;

export const SURFACE_M2_MAX = 9_999_999;

export const NB_PIECES_MAX = 1_000;
export const NB_CHAMBRES_MAX = 1_000;

export const DOCUMENTS_JURIDIQUES_MAX = 12;

/** Une galerie de bien reste une sélection d'images, jamais un album. */
export const GALERIE_MAX = 12;

const MOTIF_REFERENCE = /^[A-Z0-9]+(?:-[A-Z0-9]+)*$/;

export function referenceDepuisTitre(titre: string): string {
  return slugifier(titre, LONGUEUR_REFERENCE_BIEN_MAX).toLocaleUpperCase("fr-FR");
}

export function referenceValide(reference: unknown): boolean {
  return (
    typeof reference === "string" &&
    reference.length >= LONGUEUR_REFERENCE_BIEN_MIN &&
    reference.length <= LONGUEUR_REFERENCE_BIEN_MAX &&
    MOTIF_REFERENCE.test(reference)
  );
}

export function raisonRefusReferenceBien(reference: string): string | null {
  if (!referenceValide(reference)) {
    return (
      "Référence invalide : majuscules, chiffres et tirets simples, " +
      `de ${LONGUEUR_REFERENCE_BIEN_MIN} à ${LONGUEUR_REFERENCE_BIEN_MAX} caractères, ` +
      "sans séparateur en tête ni en fin."
    );
  }
  return null;
}

export const TYPES_TRANSACTION = ["VENTE", "LOCATION"] as const;

export const LIBELLES_TYPES_TRANSACTION: Record<(typeof TYPES_TRANSACTION)[number], string> = {
  VENTE: "À vendre",
  LOCATION: "À louer",
};

export type TypeTransaction = (typeof TYPES_TRANSACTION)[number];

export const CHAMPS_SAISIE_BIEN = [
  "titre",
  "typeTransaction",
  "localisation",
  "quartier",
  "prixFcfa",
  "surfaceM2",
  "nbPieces",
  "nbChambres",
  "description",
  "documentsJuridiques",
  "couvertureMediaId",
  "galerie",
] as const;

export type ChampSaisieBien = (typeof CHAMPS_SAISIE_BIEN)[number];

export type ErreursSaisieBien = Partial<Record<ChampSaisieBien, string>>;

export function erreursSaisieBien(saisie: SaisieBien): ErreursSaisieBien {
  const erreurs: ErreursSaisieBien = {};

  if (saisie.titre.trim().length === 0) {
    erreurs.titre = "Titre requis";
  } else if (saisie.titre.length > LONGUEUR_TITRE_BIEN_MAX) {
    erreurs.titre = "Titre trop long";
  }

  if (!TYPES_TRANSACTION.includes(saisie.typeTransaction)) {
    erreurs.typeTransaction = "Choisissez un type de transaction.";
  }

  if (saisie.localisation.trim().length === 0) {
    erreurs.localisation = "Localisation requise";
  } else if (saisie.localisation.length > LONGUEUR_LOCALISATION_BIEN_MAX) {
    erreurs.localisation = "Localisation trop longue";
  }

  if (
    saisie.quartier !== null &&
    saisie.quartier.length > 0 &&
    (saisie.quartier.trim().length === 0 || saisie.quartier.length > LONGUEUR_QUARTIER_BIEN_MAX)
  ) {
    erreurs.quartier = "Quartier invalide ou trop long";
  }

  if (!entierValide(saisie.prixFcfa, PRIX_FCFA_MAX)) {
    erreurs.prixFcfa = "Prix en FCFA invalide";
  }

  if (saisie.surfaceM2 !== null && !entierValide(saisie.surfaceM2, SURFACE_M2_MAX)) {
    erreurs.surfaceM2 = "Surface invalide";
  }

  if (saisie.nbPieces !== null && !entierValide(saisie.nbPieces, NB_PIECES_MAX)) {
    erreurs.nbPieces = "Nombre de pièces invalide";
  }

  if (saisie.nbPieces !== null && saisie.nbPieces < 1) {
    erreurs.nbPieces = "Nombre de pièces invalide : une pièce au moins";
  }

  if (saisie.nbChambres !== null && !entierValide(saisie.nbChambres, NB_CHAMBRES_MAX)) {
    erreurs.nbChambres = "Nombre de chambres invalide";
  }

  if (saisie.description !== null && saisie.description.length > LONGUEUR_DESCRIPTION_BIEN_MAX) {
    erreurs.description = "Description trop longue";
  }

  if (saisie.documentsJuridiques.length > DOCUMENTS_JURIDIQUES_MAX) {
    erreurs.documentsJuridiques =
      `Les documents juridiques ne peuvent pas dépasser ${DOCUMENTS_JURIDIQUES_MAX} fichiers.`;
  } else if (
    new Set(saisie.documentsJuridiques).size !== saisie.documentsJuridiques.length
  ) {
    erreurs.documentsJuridiques =
      "Un document juridique ne peut pas figurer deux fois.";
  } else if (
    saisie.documentsJuridiques.some(
      (id) => !schemaIdentifiant.safeParse(id).success
    )
  ) {
    erreurs.documentsJuridiques =
      "Un document juridique porte un identifiant invalide.";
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
  } else if (
    saisie.galerie.some((id) => !schemaIdentifiant.safeParse(id).success)
  ) {
    erreurs.galerie = "La galerie contient une image invalide.";
  }

  return erreurs;
}

export function raisonRefusSaisieBien(saisie: SaisieBien): string | null {
  const erreurs = erreursSaisieBien(saisie);
  for (const champ of CHAMPS_SAISIE_BIEN) {
    const message = erreurs[champ];
    if (message) {
      return message;
    }
  }
  return null;
}

export interface CiblePublicationBien {
  statut: StatutPublication;
  titre: string;
  typeTransaction: TypeTransaction;
  localisation: string;
  prixFcfa: number;
  couvertureMediaId: string | null;
}

export function raisonRefusPublicationBien(
  bien: CiblePublicationBien
): string | null {
  if (bien.statut === "ARCHIVE") {
    return "Ce bien est archivé : il ne peut plus être publié.";
  }

  if (bien.titre.trim().length === 0) {
    return "Renseignez un titre : l'annonce ne peut pas être anonyme.";
  }

  if (!TYPES_TRANSACTION.includes(bien.typeTransaction)) {
    return "Choisissez un type de transaction avant de publier.";
  }

  if (bien.localisation.trim().length === 0) {
    return "Renseignez une localisation : l'annonce doit dire où se trouve le bien.";
  }

  if (!entierValide(bien.prixFcfa, PRIX_FCFA_MAX)) {
    return "Renseignez un prix en FCFA valide avant de publier.";
  }

  if (bien.couvertureMediaId === null) {
    return "Choisissez une couverture : l'annonce ne peut pas s'afficher sans image.";
  }

  return null;
}

function entierValide(valeur: unknown, maximum: number): valeur is number {
  return (
    typeof valeur === "number" &&
    Number.isInteger(valeur) &&
    valeur >= 0 &&
    valeur <= maximum
  );
}

export function filtrerBiens(
  biens: readonly BienImmobilier[],
  filtres: FiltresBiens
): BienImmobilier[] {
  const recherche = normaliserComparaison(filtres.recherche.trim());

  return biens.filter((bien) => {
    if (filtres.type !== null && bien.typeTransaction !== filtres.type) {
      return false;
    }
    if (filtres.statut !== null && bien.statut !== filtres.statut) {
      return false;
    }
    if (recherche.length === 0) {
      return true;
    }

    return [
      bien.reference,
      bien.titre,
      bien.localisation,
      bien.description ?? "",
    ].some((texte) => normaliserComparaison(texte).includes(recherche));
  });
}

export function trierBiens(biens: readonly BienImmobilier[]): BienImmobilier[] {
  return [...biens].sort((a, b) => {
    const difference = Date.parse(b.misAJourLe) - Date.parse(a.misAJourLe);
    return difference !== 0 ? difference : a.titre.localeCompare(b.titre, "fr");
  });
}
