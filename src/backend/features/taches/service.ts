import type { AuditJournal } from "@/backend/audit/journal";
import { ApiError } from "@/backend/core/errors";
import { isUuid } from "@/backend/core/validation";
import { requirePermission } from "@/backend/security/authorization";
import type { SecurityContext } from "@/backend/security/authorization";

import {
  modificationTacheSchema,
  saisieTacheSchema,
  type ModificationTache,
  type SaisieTache,
} from "./schema";

export interface TacheRecord {
  id: string;
  chantierId: string;
  titre: string;
  description: string | null;
  statut: string;
  priorite: string;
  dateDebut: Date | null;
  dateFin: Date | null;
  montantFcfa: number | null;
  ordre: number;
}

/**
 * Dépôt des tâches. Les méthodes de périmètre (`chantierExiste`,
 * `clientDuChantier`, `isAssigned`) sont séparées de la CRUD : le service les
 * appelle avant toute écriture, et le dépôt ne décide jamais d'une autorisation.
 */
export interface TacheCreation {
  chantierId: string;
  titre: string;
  description: string | null;
  priorite: string;
  dateDebut: Date | null;
  dateFin: Date | null;
  montantFcfa: number | null;
}

export interface TacheRepository {
  listByChantier(chantierId: string): Promise<TacheRecord[]>;
  find(tacheId: string): Promise<TacheRecord | null>;
  create(input: TacheCreation): Promise<TacheRecord>;
  update(tacheId: string, modifications: Partial<TacheRecord>): Promise<TacheRecord>;
  delete(tacheId: string): Promise<boolean>;
  chantierExiste(chantierId: string): Promise<boolean>;
  clientDuChantier(chantierId: string): Promise<string | null>;
  isAssigned(chantierId: string, chefProjetId: string): Promise<boolean>;
}

export interface TraceTechnique {
  ip?: string | null;
  userAgent?: string | null;
  requestId?: string | null;
}

export interface TaskServiceDependencies {
  repository: TacheRepository;
  audit: AuditJournal;
  now?: () => Date;
}

function introuvable(): ApiError {
  return new ApiError("INTROUVABLE", "Tâche introuvable.", 404);
}

/**
 * Autorisation d'écriture : le droit serveur d'abord, puis le périmètre —
 * le super-administrateur voit tout, le chef de projet ne touche que ses
 * attributions actives. Le client n'a jamais d'écriture.
 */
async function verifierEcriture(
  service: { deps: TaskServiceDependencies },
  context: SecurityContext,
  chantierId: string
): Promise<void> {
  requirePermission(context, "projects.tasks.manage");

  if (!isUuid(chantierId)) {
    throw introuvable();
  }
  const existe = await service.deps.repository.chantierExiste(chantierId);
  if (!existe) {
    throw introuvable();
  }
  if (context.profile.role === "CHEF_DE_PROJET") {
    const attribue = await service.deps.repository.isAssigned(chantierId, context.profile.id);
    if (!attribue) {
      throw new ApiError("FORBIDDEN", "Ce chantier ne fait pas partie de votre périmètre.", 403);
    }
  }
}

/** Lecture : chef attribué, client propriétaire, ou lecture globale. */
async function verifierLecture(
  service: { deps: TaskServiceDependencies },
  context: SecurityContext,
  chantierId: string
): Promise<void> {
  if (!isUuid(chantierId)) {
    throw introuvable();
  }
  if (context.profile.role === "CLIENT") {
    const clientId = await service.deps.repository.clientDuChantier(chantierId);
    if (clientId !== context.profile.id) {
      throw new ApiError("FORBIDDEN", "Ce chantier ne fait pas partie de votre périmètre.", 403);
    }
    return;
  }
  if (context.profile.role === "CHEF_DE_PROJET") {
    const attribue = await service.deps.repository.isAssigned(chantierId, context.profile.id);
    if (!attribue) {
      throw new ApiError("FORBIDDEN", "Ce chantier ne fait pas partie de votre périmètre.", 403);
    }
  }
}

/**
 * CRUD des tâches de chantier. Le chef de projet manage ses tâches via le
 * back-office ; le client les lit dans son espace. Le montant porté par une
 * tâche alimente la notification d'échéance J-14 côté client.
 */
export function createTaskService(dependencies: TaskServiceDependencies) {
  const now = dependencies.now ?? (() => new Date());
  const deps = { repository: dependencies.repository, audit: dependencies.audit, now };

  async function create(
    context: SecurityContext,
    chantierId: string,
    input: SaisieTache,
    trace: TraceTechnique
  ): Promise<TacheRecord> {
    await verifierEcriture({ deps }, context, chantierId);

    const analyse = saisieTacheSchema.safeParse(input);
    if (!analyse.success) {
      throw new ApiError("VALIDATION", "Saisie de tâche invalide.", 400);
    }
    const saisie = analyse.data;

    const creee = await deps.repository.create({
      chantierId,
      titre: saisie.titre,
      description: saisie.description ?? null,
      priorite: saisie.priorite,
      dateDebut: saisie.dateDebut ? new Date(saisie.dateDebut) : null,
      dateFin: saisie.dateFin ? new Date(saisie.dateFin) : null,
      montantFcfa: saisie.montantFcfa ?? null,
    });

    await deps.audit.record({
      action: "tache.creee",
      actorId: context.profile.id,
      entity: "tache",
      entityId: creee.id,
      after: { chantierId, titre: creee.titre, montantFcfa: creee.montantFcfa },
      ip: trace.ip ?? null,
      userAgent: trace.userAgent ?? null,
      requestId: trace.requestId ?? null,
    });

    return creee;
  }

  async function list(context: SecurityContext, chantierId: string): Promise<TacheRecord[]> {
    await verifierLecture({ deps }, context, chantierId);
    return deps.repository.listByChantier(chantierId);
  }

  async function update(
    context: SecurityContext,
    chantierId: string,
    tacheId: string,
    input: ModificationTache,
    trace: TraceTechnique
  ): Promise<TacheRecord> {
    await verifierEcriture({ deps }, context, chantierId);
    if (!isUuid(tacheId)) {
      throw introuvable();
    }

    const existante = await deps.repository.find(tacheId);
    if (!existante || existante.chantierId !== chantierId) {
      // Un identifiant d'une autre chantier est un 404, jamais un 403 qui
      // confirmerait l'existence d'une ressource étrangère.
      throw introuvable();
    }

    const analyse = modificationTacheSchema.safeParse(input);
    if (!analyse.success) {
      throw new ApiError("VALIDATION", "Modification de tâche invalide.", 400);
    }
    const saisie = analyse.data;

    const modifications: Partial<TacheRecord> = {};
    if (saisie.titre !== undefined) modifications.titre = saisie.titre;
    if (saisie.description !== undefined) modifications.description = saisie.description ?? null;
    if (saisie.priorite !== undefined) modifications.priorite = saisie.priorite;
    if (saisie.dateDebut !== undefined)
      modifications.dateDebut = saisie.dateDebut ? new Date(saisie.dateDebut) : null;
    if (saisie.dateFin !== undefined)
      modifications.dateFin = saisie.dateFin ? new Date(saisie.dateFin) : null;
    if (saisie.montantFcfa !== undefined) modifications.montantFcfa = saisie.montantFcfa ?? null;

    // Cohérence des dates sur l'état résultant, pas seulement sur le diff.
    const dateDebut = modifications.dateDebut ?? existante.dateDebut;
    const dateFin = modifications.dateFin ?? existante.dateFin;
    if (dateDebut && dateFin && dateFin < dateDebut) {
      throw new ApiError("VALIDATION", "La date de fin précède la date de début.", 400);
    }

    const miseAJour = await deps.repository.update(tacheId, modifications);

    await deps.audit.record({
      action: "tache.modifiee",
      actorId: context.profile.id,
      entity: "tache",
      entityId: tacheId,
      before: { chantierId, titre: existante.titre, montantFcfa: existante.montantFcfa },
      after: { chantierId, titre: miseAJour.titre, montantFcfa: miseAJour.montantFcfa },
      ip: trace.ip ?? null,
      userAgent: trace.userAgent ?? null,
      requestId: trace.requestId ?? null,
    });

    return miseAJour;
  }

  async function deleteTache(
    context: SecurityContext,
    chantierId: string,
    tacheId: string,
    trace: TraceTechnique
  ): Promise<void> {
    await verifierEcriture({ deps }, context, chantierId);
    if (!isUuid(tacheId)) {
      throw introuvable();
    }

    const existante = await deps.repository.find(tacheId);
    if (!existante || existante.chantierId !== chantierId) {
      throw introuvable();
    }

    await deps.repository.delete(tacheId);
    await deps.audit.record({
      action: "tache.supprimee",
      actorId: context.profile.id,
      entity: "tache",
      entityId: tacheId,
      before: { chantierId, titre: existante.titre },
      ip: trace.ip ?? null,
      userAgent: trace.userAgent ?? null,
      requestId: trace.requestId ?? null,
    });
  }

  return { create, list, update, delete: deleteTache, deps };
}
