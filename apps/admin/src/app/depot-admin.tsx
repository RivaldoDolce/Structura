/**
 * Contexte du dépôt de données.
 *
 * Un écran ne connaît jamais l'implémentation du transport : il reçoit une
 * `AdminRepository` par le contexte et appelle des méthodes. Ce point
 * d'injection unique est ce qui permettra de passer du mock à l'API HTTP
 * (Phase 6) en changeant une seule ligne dans `main.tsx`, sans toucher un
 * seul écran.
 */
import { createContext, use } from "react";
import type { ReactNode } from "react";

import type { AdminRepository } from "@/repositories/admin-repository";

const ContexteDepot = createContext<AdminRepository | null>(null);

export interface FournisseurDepotProps {
  depot: AdminRepository;
  children: ReactNode;
}

export function FournisseurDepot({ depot, children }: FournisseurDepotProps) {
  return <ContexteDepot value={depot}>{children}</ContexteDepot>;
}

/**
 * Dépôt courant.
 *
 * Lève une erreur hors fournisseur plutôt que de renvoyer `null` : un écran
 * rendu sans dépôt est un bug de câblage qui doit tomber en tests, pas
 * afficher un écran vide en production.
 */
export function useDepot(): AdminRepository {
  const depot = use(ContexteDepot);
  if (!depot) {
    throw new Error("useDepot doit être utilisé dans un FournisseurDepot");
  }
  return depot;
}
