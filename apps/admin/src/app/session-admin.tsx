/**
 * Session courante, disponible pour tous les écrans.
 *
 * Elle est posée par la garde de session (`app/router.tsx`), au moment où la
 * session est connue et validée. Les écrans la lisent pour décider ce qu'ils
 * affichent : un rôle ne doit jamais voir un bouton qui échouera en 403 quand
 * ce bouton peut simplement ne pas exister (cahier §28.2, principe de
 * visibilité des permissions).
 *
 * Ce contexte ne remplace pas la vérification côté serveur : il évite
 * d'afficher une action inutile, rien de plus.
 */
import { createContext, use } from "react";
import type { ReactNode } from "react";

import type { SessionAdmin } from "@/schemas/admin";

const ContexteSession = createContext<SessionAdmin | null>(null);

export interface FournisseurSessionProps {
  session: SessionAdmin;
  children: ReactNode;
}

export function FournisseurSession({ session, children }: FournisseurSessionProps) {
  return <ContexteSession value={session}>{children}</ContexteSession>;
}

/** Session courante ; lève hors fournisseur, comme le dépôt. */
export function useSessionCourante(): SessionAdmin {
  const session = use(ContexteSession);
  if (!session) {
    throw new Error("useSessionCourante doit être utilisé dans un FournisseurSession");
  }
  return session;
}
