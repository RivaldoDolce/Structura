import { Badge } from "@/components/ui";
import { LIBELLES_STATUTS_COMMANDE } from "@/domaine/commerce";

import type { StatutCommande } from "@/domaine/commerce";

/**
 * Statut d’une commande, écrit en toutes lettres.
 *
 * La teinte confirme le mot sans le remplacer : un opérateur doit pouvoir
 * distinguer « Payée » de « Livrée » sans se fier à la couleur.
 */
export function BadgeStatutCommande({ statut }: { statut: StatutCommande }) {
  switch (statut) {
    case "PAYE":
      return <Badge ton="succes">{LIBELLES_STATUTS_COMMANDE[statut]}</Badge>;
    case "LIVRE":
      return <Badge ton="info">{LIBELLES_STATUTS_COMMANDE[statut]}</Badge>;
    case "EN_ATTENTE":
      return <Badge ton="attention">{LIBELLES_STATUTS_COMMANDE[statut]}</Badge>;
    case "REMBOURSE":
      return <Badge ton="attention">{LIBELLES_STATUTS_COMMANDE[statut]}</Badge>;
    case "ANNULE":
      return <Badge ton="neutre">{LIBELLES_STATUTS_COMMANDE[statut]}</Badge>;
  }
}
