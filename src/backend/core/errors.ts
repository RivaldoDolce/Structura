/** Codes exposes par l API. Ils sont stables et documentes cote client. */
export type ApiErrorCode =
  | "VALIDATION"
  | "UNAUTHORIZED"
  | "COMPTE_DESACTIVE"
  | "EMAIL_NON_VERIFIE"
  | "MFA_REQUIRED"
  | "FORBIDDEN"
  | "INTROUVABLE"
  | "CONFLIT"
  | "TROP_DE_REQUETES"
  | "CHARGE_TROP_VOLUMINEUSE"
  | "TYPE_NON_SUPPORTE"
  | "METHODE_NON_AUTORISEE"
  | "CSRF_REFUSE"
  | "SERVICE_INDISPONIBLE"
  | "INTERNE";

/**
 * Erreur attendue par la couche HTTP. Le message doit rester generique : il
 * peut etre affiche tel quel et ne doit jamais contenir de secret, de chemin
 * de fichier ou de detail d infrastructure.
 */
export class ApiError extends Error {
  public readonly code: ApiErrorCode;
  public readonly status: number;
  /** Erreurs de validation par champ, sans jamais refleter la valeur recue. */
  public fields?: Record<string, string[]>;

  constructor(code: ApiErrorCode, message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
  }
}

export function isApiError(value: unknown): value is ApiError {
  return value instanceof ApiError;
}
