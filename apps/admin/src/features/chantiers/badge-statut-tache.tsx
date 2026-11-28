import { Badge } from "@/components/ui";
import { LIBELLES_STATUTS_TACHE } from "@/domaine/chantiers";

import type { StatutTache } from "@/domaine/chantiers";

/** Statut d’une tâche, lisible sans dépendre de la couleur. */
export function BadgeStatutTache({ statut }: { statut: StatutTache }) {
  switch (statut) {
    case "A_FAIRE":
      return <Badge ton="neutre">{LIBELLES_STATUTS_TACHE[statut]}</Badge>;
    case "EN_COURS":
      return <Badge ton="info">{LIBELLES_STATUTS_TACHE[statut]}</Badge>;
    case "EN_ATTENTE":
      return <Badge ton="attention">{LIBELLES_STATUTS_TACHE[statut]}</Badge>;
    case "TERMINEE":
      return <Badge ton="succes">{LIBELLES_STATUTS_TACHE[statut]}</Badge>;
    case "ANNULEE":
      return <Badge ton="danger">{LIBELLES_STATUTS_TACHE[statut]}</Badge>;
  }
}
