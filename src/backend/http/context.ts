import { ApiError } from "@/backend/core/errors";
import type { SecurityContext } from "@/backend/security/authorization";

/** Narrowing defensif : une route authentifiee ne doit jamais recevoir null. */
export function requireContext(context: SecurityContext | null): SecurityContext {
  if (!context) {
    throw new ApiError("UNAUTHORIZED", "Session invalide ou expirée.", 401);
  }
  return context;
}
