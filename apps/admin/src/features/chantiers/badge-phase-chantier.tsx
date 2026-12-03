import { Badge } from "@/components/ui";
import { LIBELLES_PHASES_CHANTIER } from "@/domaine/chantiers";

import type { PhaseChantier } from "@/domaine/chantiers";

/**
 * Phase d’un chantier, écrite en toutes lettres.
 *
 * Trois tons seulement : l'etude de bureau reste grise, les phases de terrain
 * prennent la teinte d'activite, la livraison prend la réussite. `attention`
 * est reserve aux vrais blocages — une phase n'est jamais une alerte.
 */
export function BadgePhaseChantier({ phase }: { phase: PhaseChantier }) {
  switch (phase) {
    case "ETUDE":
      return <Badge ton="neutre">{LIBELLES_PHASES_CHANTIER[phase]}</Badge>;
    case "FONDATIONS":
    case "ELEVATION":
    case "CHARPENTE":
    case "COUVERTURE":
      return <Badge ton="info">{LIBELLES_PHASES_CHANTIER[phase]}</Badge>;
    case "INSTALLATIONS":
    case "FINITIONS":
      return <Badge ton="info">{LIBELLES_PHASES_CHANTIER[phase]}</Badge>;
    case "LIVRAISON":
      return <Badge ton="succes">{LIBELLES_PHASES_CHANTIER[phase]}</Badge>;
  }
}
