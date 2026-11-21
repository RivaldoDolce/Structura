import { Badge } from "@/components/ui/badge";

import type { Lead } from "@/schemas/leads";

/**
 * Statut d'un lead, écrit en toutes lettres.
 *
 * Le statut commercial n'est pas un statut éditorial : « Converti » n'est pas
 * « Publié ». Ce badge dédié évite de faire porter au composant de publication
 * un vocabulaire qu'il ne connaît pas, tout en gardant la même règle : la
 * couleur confirme le mot, elle ne le remplace jamais.
 */
export function BadgeStatutLead({ statut }: { statut: Lead["statut"] }) {
  switch (statut) {
    case "CONVERTI":
      return <Badge ton="succes">Converti</Badge>;
    case "QUALIFIE":
      return <Badge ton="info">Qualifié</Badge>;
    case "EN_COURS":
      return <Badge ton="attention">En cours</Badge>;
    case "PERDU":
      return <Badge ton="neutre">Perdu</Badge>;
    default:
      return <Badge ton="attention">Nouveau</Badge>;
  }
}
