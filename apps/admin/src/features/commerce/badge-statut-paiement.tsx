import { Badge } from "@/components/ui";
import { LIBELLES_STATUTS_PAIEMENT } from "@/domaine/commerce";

import type { StatutPaiement } from "@/domaine/commerce";

/**
 * Statut d’un paiement, écrit en toutes lettres.
 *
 * Un succès, un échec et un remboursement ne se confondent jamais : ce sont
 * trois histoires comptables différentes, pas trois nuances d’une même teinte.
 */
export function BadgeStatutPaiement({ statut }: { statut: StatutPaiement }) {
  switch (statut) {
    case "SUCCES":
      return <Badge ton="succes">{LIBELLES_STATUTS_PAIEMENT[statut]}</Badge>;
    case "EN_ATTENTE":
      return <Badge ton="attention">{LIBELLES_STATUTS_PAIEMENT[statut]}</Badge>;
    case "ECHEC":
      return <Badge ton="danger">{LIBELLES_STATUTS_PAIEMENT[statut]}</Badge>;
    case "REMBOURSE":
      return <Badge ton="info">{LIBELLES_STATUTS_PAIEMENT[statut]}</Badge>;
  }
}
