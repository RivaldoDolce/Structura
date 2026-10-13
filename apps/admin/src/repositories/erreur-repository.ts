/**
 * Erreur normalisée du transport de données.
 *
 * Les codes reprennent ceux de `src/backend/core/errors.ts` afin que le
 * mapping vers les écrans soit le même aujourd'hui avec le mock et demain
 * avec l'API : `FORBIDDEN` produit l'état « permission insuffisante »,
 * `UNAUTHORIZED` l'état « session expirée », le reste l'état « erreur ».
 *
 * Le catalogue est déclaré une fois en tuple : le type et le test de
 * couverture d'affichage dérivent de la même source, sans recopie.
 */
export const CODES_ERREUR_REPOSITORY = [
  "VALIDATION_ERROR",
  "UNAUTHORIZED",
  "FORBIDDEN",
  "NOT_FOUND",
  "CONFLICT",
  "RATE_LIMITED",
  "INTERNAL",
] as const;

export type CodeErreurRepository = (typeof CODES_ERREUR_REPOSITORY)[number];

export class ErreurRepository extends Error {
  public readonly code: CodeErreurRepository;

  constructor(code: CodeErreurRepository, message: string) {
    super(message);
    this.name = "ErreurRepository";
    this.code = code;
  }
}

/** Vrai si la valeur est une erreur de transport identifiable. */
export function estErreurRepository(valeur: unknown): valeur is ErreurRepository {
  return valeur instanceof ErreurRepository;
}

/**
 * Ramène toute cause de rejet à une erreur de code connu.
 *
 * Une promesse rejetée par le transport peut porter n'importe quoi : sans
 * normalisation, un écran afficherait `undefined` à la place du message.
 * Une erreur déjà typée est conservée telle quelle, code compris.
 */
export function normaliserErreur(cause: unknown): ErreurRepository {
  if (estErreurRepository(cause)) {
    return cause;
  }
  return new ErreurRepository("INTERNAL", messageDeCause(cause));
}

/** Message exploitable d'une cause quelconque — jamais une chaîne vide. */
function messageDeCause(cause: unknown): string {
  if (cause instanceof Error && cause.message.trim().length > 0) {
    return cause.message;
  }
  if (typeof cause === "string" && cause.trim().length > 0) {
    return cause;
  }
  return "Erreur de communication avec le service administrateur.";
}
