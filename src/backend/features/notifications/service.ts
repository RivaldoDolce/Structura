import type { AuditJournal } from "@/backend/audit/journal";
import { ApiError } from "@/backend/core/errors";

/** Tâche payante à venir, telle que renvoyée par le dépôt. */
export interface TacheEcheance {
  tacheId: string;
  titre: string;
  montantFcfa: number;
  dateDebut: Date;
  chantierId: string;
  chantierTitre: string;
  clientId: string;
}

export interface NotificationCreation {
  userId: string;
  type: string;
  titre: string;
  message: string;
  lien: string;
  metadata: { tacheId: string; montantFcfa: number; dateDebut: string };
}

export interface NotificationRepository {
  /**
   * Tâches payantes dont la date de début tombe dans la fenêtre [de, a[, à
   * l'exclusion des tâches terminées ou annulées. Le dépôt borne et filtre :
   * le service ne reçoit que ce qui est éligible.
   */
  tachesPaiementAvenir(input: { de: Date; a: Date }): Promise<TacheEcheance[]>;
  /** Déduplication : une notification existe-t-elle déjà pour cette tâche ? */
  existeNotificationTache(tacheId: string): Promise<boolean>;
  creer(input: NotificationCreation): Promise<void>;
}

export interface NotificationServiceDependencies {
  repository: NotificationRepository;
  audit: AuditJournal;
  now?: () => Date;
}

export interface ResultatEcheances {
  notifiees: number;
  ignorees: number;
}

const HORIZON_MIN = 1;
const HORIZON_MAX = 60;

function formaterMontant(montant: number): string {
  return new Intl.NumberFormat("fr-FR").format(montant);
}

function formaterDate(date: Date): string {
  return new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Africa/Douala",
  }).format(date);
}

/**
 * Notifications d'échéance de paiement des tâches de chantier.
 *
 * Une tâche avec montant et date de début déclenche, au plus 14 jours avant
 * son démarrage, une notification adressée au client propriétaire : il doit
 * réunir les fonds de la prochaine tâche. La déduplication repose sur le
 * dépôt (index unique partiel en base) et est revérifiée ici — deux couches
 * parce qu'un cron qui rejouerait un lot ne doit jamais spammer le client.
 */
export function createNotificationService(dependencies: NotificationServiceDependencies) {
  const now = dependencies.now ?? (() => new Date());

  async function notifierEcheances(options: { horizonJours: number }): Promise<ResultatEcheances> {
    const horizonJours = options.horizonJours;
    if (
      !Number.isInteger(horizonJours) ||
      horizonJours < HORIZON_MIN ||
      horizonJours > HORIZON_MAX
    ) {
      throw new ApiError("VALIDATION", "Horizon de notification invalide.", 400);
    }

    const de = now();
    const a = new Date(de.getTime() + horizonJours * 24 * 60 * 60 * 1000);
    const taches = await dependencies.repository.tachesPaiementAvenir({ de, a });

    let notifiees = 0;
    let ignorees = 0;
    for (const tache of taches) {
      const dejaNotifiee = await dependencies.repository.existeNotificationTache(tache.tacheId);
      if (dejaNotifiee) {
        ignorees += 1;
        continue;
      }

      await dependencies.repository.creer({
        userId: tache.clientId,
        type: "PAIEMENT_TACHE",
        titre: `Prochaine tâche à préparer : ${tache.titre}`,
        message:
          `La tâche « ${tache.titre} » du chantier « ${tache.chantierTitre} » ` +
          `débute le ${formaterDate(tache.dateDebut)}. ` +
          `Prévoyez ${formaterMontant(tache.montantFcfa)} FCFA.`,
        lien: "/compte/chantier/" + tache.chantierId,
        metadata: {
          tacheId: tache.tacheId,
          montantFcfa: tache.montantFcfa,
          dateDebut: tache.dateDebut.toISOString(),
        },
      });

      await dependencies.audit.record({
        action: "notification.echeance",
        actorId: null,
        entity: "notification",
        entityId: tache.tacheId,
        after: { type: "PAIEMENT_TACHE", tacheId: tache.tacheId, userId: tache.clientId },
        ip: null,
        userAgent: null,
        requestId: null,
      });
      notifiees += 1;
    }

    return { notifiees, ignorees };
  }

  return { notifierEcheances };
}
