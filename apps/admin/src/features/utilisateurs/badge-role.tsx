import { ROLES } from "@contracts/roles";

import { Badge } from "@/components/ui";

import type { RoleKey } from "@contracts/roles";
import type { TonBadge } from "@/components/ui";

/**
 * Rôle du compte, écrit en toutes lettres.
 *
 * Le ton suit l'élévation de privilège : `SUPER_ADMIN` est signalé comme un
 * pouvoir exceptionnel, pas comme une erreur. Le libellé reste la source de
 * l'information.
 */
const TONS: Record<RoleKey, TonBadge> = {
  CLIENT: "neutre",
  CHEF_DE_PROJET: "info",
  ADMIN: "attention",
  SUPER_ADMIN: "danger",
};

export function BadgeRole({ role }: { role: RoleKey }) {
  return <Badge ton={TONS[role]}>{ROLES[role].label}</Badge>;
}
