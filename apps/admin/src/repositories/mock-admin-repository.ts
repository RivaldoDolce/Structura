import { copier } from "@/lib/copier-json";

import { SECTIONS_DEMO } from "@/fixtures/sections";
import { TABLEAU_DE_BORD } from "@/fixtures/tableau-de-bord";
import { sessionPourRole } from "@/fixtures/session";
import { schemaSession, schemaTableauDeBord } from "@/schemas/admin";
import { SectionsEnMemoire } from "./sections-en-memoire";

import type { RoleKey } from "@contracts/roles";
import type { SessionAdmin, TableauDeBord } from "@/schemas/admin";
import type { SaisieCreationSection, SaisieSection, SectionMetier } from "@/schemas/section";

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
 *
 * Les sections ont leur propre magasin (`SectionsEnMemoire`) : les règles de
 * publication et de réordonnancement sont des décisions de gestion, et elles
 * n'ont rien à faire dans un dépôt qui se contente de livrer la session et le
 * tableau de bord.
 */
export class MockAdminRepository implements AdminRepository {
  private readonly session: SessionAdmin;
  private readonly tableauDeBord: TableauDeBord;
  private readonly sections: SectionsEnMemoire;
  private readonly latenceMs: number;

  constructor(options: OptionsMockRepository = {}) {
    this.session = schemaSession.parse(sessionPourRole(options.role ?? "ADMIN"));
    this.tableauDeBord = schemaTableauDeBord.parse(TABLEAU_DE_BORD);
    this.sections = new SectionsEnMemoire(SECTIONS_DEMO);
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

  async listSections(): Promise<SectionMetier[]> {
    await this.attendre();
    return this.sections.lister();
  }

  async createSection(saisie: SaisieCreationSection): Promise<SectionMetier> {
    await this.attendre();
    return this.sections.creer(saisie);
  }

  async updateSection(id: string, saisie: SaisieSection): Promise<SectionMetier> {
    await this.attendre();
    return this.sections.modifier(id, saisie);
  }

  async publishSection(id: string): Promise<SectionMetier> {
    await this.attendre();
    return this.sections.publier(id);
  }

  async unpublishSection(id: string): Promise<SectionMetier> {
    await this.attendre();
    return this.sections.depublier(id);
  }

  async setSectionActive(id: string, actif: boolean): Promise<SectionMetier> {
    await this.attendre();
    return this.sections.definirActif(id, actif);
  }

  async archiveSection(id: string): Promise<SectionMetier> {
    await this.attendre();
    return this.sections.archiver(id);
  }

  async reorderSections(ordreComplet: string[]): Promise<SectionMetier[]> {
    await this.attendre();
    return this.sections.reordonner(ordreComplet);
  }

  private async attendre(): Promise<void> {
    if (this.latenceMs === 0) {
      return;
    }
    await new Promise<void>((resolve) => setTimeout(resolve, this.latenceMs));
  }
}
