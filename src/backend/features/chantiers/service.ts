import { PhaseChantier } from "@prisma/client";

import type { AuditJournal } from "@/backend/audit/journal";
import { ApiError } from "@/backend/core/errors";
import { isUuid } from "@/backend/core/validation";
import {
  requirePermission,
  requireProjectScope,
  requireResourceOwner,
  type SecurityContext,
} from "@/backend/security/authorization";
import { can, isInternalRole, type BackendRole } from "@/backend/security/permissions";

const PHASES = new Set<string>(Object.values(PhaseChantier));
const TAILLE_PAGE_DEFAUT = 20;
const TAILLE_PAGE_MAX = 100;
const PAGE_MAX = 10_000;

export interface ChantierRecord {
  id: string;
  reference: string;
  titre: string;
  localisation: string;
  phaseActuelle: PhaseChantier;
  pourcentageAvancement: number;
  dateDebut: Date | null;
  dateFinPrevue: Date | null;
  clientId: string;
}

export interface ChantierSummary {
  id: string;
  reference: string;
  titre: string;
  localisation: string;
  phaseActuelle: PhaseChantier;
  pourcentageAvancement: number;
  dateDebut: Date | null;
  dateFinPrevue: Date | null;
}

export interface PageResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ChantierRepository {
  listByClient(input: { clientId: string; offset: number; limit: number }): Promise<{
    items: ChantierRecord[];
    total: number;
  }>;
  listByChef(input: { chefProjetId: string; offset: number; limit: number }): Promise<{
    items: ChantierRecord[];
    total: number;
  }>;
  listAll(input: { offset: number; limit: number }): Promise<{
    items: ChantierRecord[];
    total: number;
  }>;
  findById(id: string): Promise<ChantierRecord | null>;
  isAssigned(projectId: string, chefProjetId: string): Promise<boolean>;
  updateProgress(input: {
    id: string;
    pourcentageAvancement: number;
    phaseActuelle: PhaseChantier;
    updatedAt: Date;
    /** Chef dont l attribution active doit etre reverifiee dans la transaction. */
    requiredChefId: string | null;
  }): Promise<ChantierRecord>;
  findUser(id: string): Promise<{ id: string; role: BackendRole; active: boolean } | null>;
  assign(input: {
    projectId: string;
    chefProjetId: string;
    actorId: string;
    at: Date;
  }): Promise<void>;
  revoke(input: { projectId: string; chefProjetId: string; at: Date }): Promise<boolean>;
}

export interface ProjectServiceDependencies {
  repository: ChantierRepository;
  audit: AuditJournal;
  now?: () => Date;
}

interface TraceTechnique {
  ip?: string | null;
  userAgent?: string | null;
  requestId?: string | null;
}

function introuvable(): ApiError {
  return new ApiError("INTROUVABLE", "Chantier introuvable.", 404);
}

function invalide(message: string): ApiError {
  return new ApiError("VALIDATION", message, 400);
}

function vue(record: ChantierRecord): ChantierSummary {
  return {
    id: record.id,
    reference: record.reference,
    titre: record.titre,
    localisation: record.localisation,
    phaseActuelle: record.phaseActuelle,
    pourcentageAvancement: record.pourcentageAvancement,
    dateDebut: record.dateDebut,
    dateFinPrevue: record.dateFinPrevue,
  };
}

function bornerPagination(options: { page: number; pageSize: number }) {
  const demande = Number.isInteger(options.page) && options.page > 0 ? options.page : 1;
  const page = Math.min(PAGE_MAX, demande);
  const brut = Number.isInteger(options.pageSize) ? options.pageSize : TAILLE_PAGE_DEFAUT;
  const pageSize = Math.min(TAILLE_PAGE_MAX, Math.max(1, brut));
  return { page, pageSize, offset: (page - 1) * pageSize };
}

export function createProjectService(dependencies: ProjectServiceDependencies) {
  const now = dependencies.now ?? (() => new Date());

  function verifierLecture(context: SecurityContext): void {
    if (!isInternalRole(context.profile.role)) {
      return;
    }
    if (
      !can(context.profile.role, "projects.read.all") &&
      !can(context.profile.role, "projects.read.assigned")
    ) {
      throw new ApiError(
        "FORBIDDEN",
        "Vous n’avez pas les droits nécessaires pour cette action.",
        403
      );
    }
  }

  async function list(
    context: SecurityContext,
    options: { page: number; pageSize: number }
  ): Promise<PageResult<ChantierSummary>> {
    verifierLecture(context);
    const { page, pageSize, offset } = bornerPagination(options);

    let resultat: { items: ChantierRecord[]; total: number };
    if (context.profile.role === "CLIENT") {
      resultat = await dependencies.repository.listByClient({
        clientId: context.profile.id,
        offset,
        limit: pageSize,
      });
    } else if (context.profile.role === "CHEF_DE_PROJET") {
      resultat = await dependencies.repository.listByChef({
        chefProjetId: context.profile.id,
        offset,
        limit: pageSize,
      });
    } else {
      resultat = await dependencies.repository.listAll({ offset, limit: pageSize });
    }

    return {
      items: resultat.items.map(vue),
      total: resultat.total,
      page,
      pageSize,
    };
  }

  async function get(context: SecurityContext, id: string): Promise<ChantierSummary> {
    verifierLecture(context);
    if (!isUuid(id)) {
      throw introuvable();
    }
    const record = await dependencies.repository.findById(id);
    if (!record) {
      throw introuvable();
    }

    if (context.profile.role === "CLIENT") {
      requireResourceOwner(context, record.clientId);
    } else if (context.profile.role === "CHEF_DE_PROJET") {
      const attribue = await dependencies.repository.isAssigned(id, context.profile.id);
      if (!attribue) {
        throw introuvable();
      }
    }

    return vue(record);
  }

  async function updateProgress(
    context: SecurityContext,
    input: {
      id: string;
      pourcentageAvancement: number;
      phaseActuelle: PhaseChantier;
    } & TraceTechnique
  ): Promise<ChantierSummary> {
    requirePermission(context, "projects.progress.update");
    if (!isUuid(input.id)) {
      throw introuvable();
    }
    if (
      !Number.isInteger(input.pourcentageAvancement) ||
      input.pourcentageAvancement < 0 ||
      input.pourcentageAvancement > 100
    ) {
      throw invalide("Le pourcentage d’avancement doit être un entier entre 0 et 100.");
    }
    if (!PHASES.has(input.phaseActuelle)) {
      throw invalide("Phase de chantier inconnue.");
    }

    const record = await dependencies.repository.findById(input.id);
    if (!record) {
      throw introuvable();
    }

    const attribue = await dependencies.repository.isAssigned(input.id, context.profile.id);
    requireProjectScope(context, { assigned: attribue });

    const misAJour = await dependencies.repository.updateProgress({
      id: input.id,
      pourcentageAvancement: input.pourcentageAvancement,
      phaseActuelle: input.phaseActuelle,
      updatedAt: now(),
      requiredChefId: context.profile.role === "CHEF_DE_PROJET" ? context.profile.id : null,
    });

    await dependencies.audit.record({
      action: "chantier.avancement",
      actorId: context.profile.id,
      entity: "chantier",
      entityId: input.id,
      before: {
        pourcentageAvancement: record.pourcentageAvancement,
        phaseActuelle: record.phaseActuelle,
      },
      after: {
        pourcentageAvancement: input.pourcentageAvancement,
        phaseActuelle: input.phaseActuelle,
      },
      ip: input.ip ?? null,
      userAgent: input.userAgent ?? null,
      requestId: input.requestId ?? null,
    });

    return vue(misAJour);
  }

  async function assign(
    context: SecurityContext,
    input: { projectId: string; chefProjetId: string } & TraceTechnique
  ): Promise<void> {
    requirePermission(context, "projects.assign");
    if (!isUuid(input.projectId)) {
      throw introuvable();
    }
    if (!isUuid(input.chefProjetId)) {
      throw invalide("Chef de projet invalide.");
    }
    if (input.chefProjetId === context.profile.id) {
      throw new ApiError("FORBIDDEN", "L’auto-attribution est interdite.", 403);
    }

    const projet = await dependencies.repository.findById(input.projectId);
    if (!projet) {
      throw introuvable();
    }

    const cible = await dependencies.repository.findUser(input.chefProjetId);
    if (!cible || cible.role !== "CHEF_DE_PROJET" || !cible.active) {
      throw invalide("La cible doit être un chef de projet actif.");
    }

    await dependencies.repository.assign({
      projectId: input.projectId,
      chefProjetId: input.chefProjetId,
      actorId: context.profile.id,
      at: now(),
    });

    await dependencies.audit.record({
      action: "chantier.attribution",
      actorId: context.profile.id,
      entity: "chantier",
      entityId: input.projectId,
      after: { chefProjetId: input.chefProjetId },
      ip: input.ip ?? null,
      userAgent: input.userAgent ?? null,
      requestId: input.requestId ?? null,
    });
  }

  async function revoke(
    context: SecurityContext,
    input: { projectId: string; chefProjetId: string } & TraceTechnique
  ): Promise<{ revoque: boolean }> {
    requirePermission(context, "projects.assign");
    if (!isUuid(input.projectId)) {
      throw introuvable();
    }
    if (!isUuid(input.chefProjetId)) {
      throw invalide("Chef de projet invalide.");
    }

    const projet = await dependencies.repository.findById(input.projectId);
    if (!projet) {
      throw introuvable();
    }

    const revoque = await dependencies.repository.revoke({
      projectId: input.projectId,
      chefProjetId: input.chefProjetId,
      at: now(),
    });

    if (revoque) {
      await dependencies.audit.record({
        action: "chantier.attribution.revoquee",
        actorId: context.profile.id,
        entity: "chantier",
        entityId: input.projectId,
        after: { chefProjetId: input.chefProjetId },
        ip: input.ip ?? null,
        userAgent: input.userAgent ?? null,
        requestId: input.requestId ?? null,
      });
    }

    return { revoque };
  }

  return { list, get, updateProgress, assign, revoke };
}
