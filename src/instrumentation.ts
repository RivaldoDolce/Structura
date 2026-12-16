import { getEnv } from "@/backend/core/env";

/** Valide la configuration des le demarrage du serveur Node, avant toute requete. */
export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    getEnv();
  }
}
