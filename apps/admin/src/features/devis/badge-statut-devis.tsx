import { Badge } from "@/components/ui/badge";

import type { StatutDevis } from "@/domaine/devis";

/**
 * Statut d'un devis, écrit en toutes lettres.
 *
 * Le vocabulaire commercial — reçu, qualifié, en cours, accepté, refusé,
 * expiré — n'a rien à voir avec le cycle éditorial. Ce badge dédié garde la
 * même règle que les autres : la couleur confirme le mot, elle ne le porte
 * jamais seule.
 */
export function BadgeStatutDevis({ statut }: { statut: StatutDevis }) {
  switch (statut) {
    case "ACCEPTE":
      return <Badge ton="succes">Accepté</Badge>;
    case "REFUSE":
      return <Badge ton="danger">Refusé</Badge>;
    case "EXPIRE":
      return <Badge ton="neutre">Expiré</Badge>;
    case "EN_COURS":
      return <Badge ton="info">En cours</Badge>;
    case "QUALIFIE":
      return <Badge ton="attention">Qualifié</Badge>;
    default:
      return <Badge ton="attention">Reçu</Badge>;
  }
}
