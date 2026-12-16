import { ApiError } from "@/backend/core/errors";

import {
  can,
  isBackendRole,
  isInternalRole,
  type BackendPermission,
  type BackendRole,
} from "./permissions";

export type MfaLevel = "aal1" | "aal2";

/** Profil minimal necessaire a l autorisation, charge depuis la base. */
export interface SecurityProfile {
  id: string;
  role: BackendRole;
  active: boolean;
  emailVerified: boolean;
  mfaLevel: MfaLevel;
  sessionId: string | null;
}

export interface SecurityContext {
  readonly profile: SecurityProfile;
}

function refus(
  message: string,
  code: "FORBIDDEN" | "COMPTE_DESACTIVE" | "EMAIL_NON_VERIFIE" | "MFA_REQUIRED" = "FORBIDDEN"
) {
  return new ApiError(code, message, 403);
}

/**
 * Construit le contexte apres verification du jeton. Le role vient de la base,
 * jamais du jeton : un utilisateur ne peut pas s attribuer un role superieur.
 */
export function createSecurityContext(profile: SecurityProfile): SecurityContext {
  if (!profile.active) {
    throw refus("Ce compte est désactivé.", "COMPTE_DESACTIVE");
  }
  if (!profile.emailVerified) {
    throw refus("Confirmez votre adresse email avant de continuer.", "EMAIL_NON_VERIFIE");
  }
  if (!isBackendRole(profile.role)) {
    throw refus("Accès refusé.");
  }
  if (isInternalRole(profile.role) && profile.mfaLevel !== "aal2") {
    throw refus("Une vérification en deux étapes est requise.", "MFA_REQUIRED");
  }
  return { profile };
}

function hasPermission(context: SecurityContext, permission: BackendPermission): boolean {
  return can(context.profile.role, permission);
}

export function requirePermission(context: SecurityContext, permission: BackendPermission): void {
  if (!hasPermission(context, permission)) {
    throw refus("Vous n’avez pas les droits nécessaires pour cette action.");
  }
}

/**
 * Perimetre d un chantier : lecture globale pour le proprietaire, lecture
 * limitee aux attributions actives pour le chef de projet. Une attribution
 * absente ou revoquee ferme l acces.
 */
export function requireProjectScope(
  context: SecurityContext,
  options: { assigned: boolean }
): void {
  if (hasPermission(context, "projects.read.all")) {
    return;
  }
  if (hasPermission(context, "projects.read.assigned") && options.assigned) {
    return;
  }
  throw refus("Ce chantier ne fait pas partie de votre périmètre.");
}

/**
 * Ressource appartenant a un client : un autre client recoit un 404, jamais
 * un 403, afin de ne pas confirmer l existence de la ressource.
 */
export function requireResourceOwner(context: SecurityContext, ownerId: string): void {
  if (context.profile.id !== ownerId) {
    throw new ApiError("INTROUVABLE", "Ressource introuvable.", 404);
  }
}
