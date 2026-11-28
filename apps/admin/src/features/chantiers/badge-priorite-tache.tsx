import { Badge } from "@/components/ui";
import { LIBELLES_PRIORITES_TACHE } from "@/domaine/chantiers";

import type { PrioriteTache } from "@/domaine/chantiers";

/** Priorité d’une tâche : un mot, pas seulement une pastille. */
export function BadgePrioriteTache({ priorite }: { priorite: PrioriteTache }) {
  switch (priorite) {
    case "BASSE":
      return <Badge ton="neutre">{LIBELLES_PRIORITES_TACHE[priorite]}</Badge>;
    case "NORMALE":
      return <Badge ton="info">{LIBELLES_PRIORITES_TACHE[priorite]}</Badge>;
    case "HAUTE":
      return <Badge ton="attention">{LIBELLES_PRIORITES_TACHE[priorite]}</Badge>;
    case "CRITIQUE":
      return <Badge ton="danger">{LIBELLES_PRIORITES_TACHE[priorite]}</Badge>;
  }
}
