export const LIMITES = {
  devis: {
    dureeValidite: 30, // jours
    /** Frais de dossier d'une demande (non bloquants, payables à l'ordre). */
    fraisDemande: 25_000, // FCFA
    /** Taille maximale d'une pièce jointe (10 Mo). */
    taillePieceMax: 10 * 1024 * 1024,
    /** Nombre maximal de pièces par demande. */
    piecesMax: 5,
    /** Types MIME acceptés pour les pièces (liste blanche côté serveur). */
    mimesPieces: ["application/pdf", "image/png", "image/jpeg", "image/webp"] as const,
  },
} as const;
