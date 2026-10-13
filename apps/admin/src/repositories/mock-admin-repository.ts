import type { RoleKey } from "@contracts/roles";

import { TABLEAU_DE_BORD } from "@/fixtures/tableau-de-bord";
import { sessionPourRole } from "@/fixtures/session";
import { schemaSession, schemaTableauDeBord } from "@/schemas/admin";
import type { SessionAdmin, TableauDeBord } from "@/schemas/admin";

import type { AdminRepository } from "./admin-repository";

export interface OptionsMockRepository {
  /** Rôle de la session délivrée — sert aux tests de permissions et à la démonstration. */
  role?: RoleKey;
  /** Délai artificiel, pour rendre visibles les états de chargement de l'interface. */
  latenceMs?: number;
}

/**
 * Implémentation en mémoire du contrat.
 *
 * Elle se comporte comme le fera l'API : les données sont validées une fois à
 * la frontière, puis recopiées à chaque lecture — un écran qui modifierait la
 * valeur reçue ne corrompt pas la source, au prix d'un objet figé.
 */
export class MockAdminRepository implements AdminRepository {
  private readonly session: SessionAdmin;
  private readonly tableauDeBord: TableauDeBord;
  private readonly latenceMs: number;

  constructor(options: OptionsMockRepository = {}) {
    this.session = schemaSession.parse(sessionPourRole(options.role ?? "ADMIN"));
    this.tableauDeBord = schemaTableauDeBord.parse(TABLEAU_DE_BORD);
    this.latenceMs = Math.max(0, options.latenceMs ?? 0);
  }

  async getSession(): Promise<SessionAdmin> {
    await this.attendre();
    return copier(this.session);
  }

  async getDashboard(): Promise<TableauDeBord> {
    await this.attendre();
    return copier(this.tableauDeBord);
  }

  private async attendre(): Promise<void> {
    if (this.latenceMs === 0) {
      return;
    }
    await new Promise<void>((resolve) => setTimeout(resolve, this.latenceMs));
  }
}

/** Les DTO sont JSON : la copie paraller neutre toute référence résiduelle. */
function copier<T>(valeur: T): T {
  return JSON.parse(JSON.stringify(valeur)) as T;
}
