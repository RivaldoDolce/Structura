import { Badge } from "@/components/ui";
import { LIBELLES_STATUTS_UTILISATEUR } from "@/domaine/utilisateurs";

import type { StatutUtilisateur } from "@/domaine/utilisateurs";

/** Statut du compte : le mot d'abord, la teinte en confirmation. */
const TONS: Record<StatutUtilisateur, "succes" | "attention" | "neutre"> = {
  ACTIF: "succes",
  INVITE: "attention",
  REVOQUE: "neutre",
};

export function BadgeStatutUtilisateur({ statut }: { statut: StatutUtilisateur }) {
  return <Badge ton={TONS[statut]}>{LIBELLES_STATUTS_UTILISATEUR[statut]}</Badge>;
}
