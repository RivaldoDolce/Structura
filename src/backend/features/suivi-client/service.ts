import { ApiError } from "@/backend/core/errors";
import { isUuid } from "@/backend/core/validation";

/** Prochaine échéance de paiement d'un chantier, vue par le client. */
export interface EcheanceClient {
  tacheId: string;
  titre: string;
  montantFcfa: number;
  dateDebut: Date;
  joursRestants: number;
}

export interface TacheClient {
  id: string;
  titre: string;
  statut: "A_FAIRE" | "EN_COURS" | "EN_ATTENTE" | "TERMINEE" | "ANNULEE";
  dateDebut: Date | null;
  montantFcfa: number | null;
}

export interface ChantierClientResume {
  id: string;
  reference: string;
  titre: string;
  localisation: string;
  phaseActuelle: string;
  pourcentageAvancement: number;
  dateFinPrevue: Date | null;
  prochaineEcheance: EcheanceClient | null;
}

export interface ChantierClientDetail extends Omit<ChantierClientResume, "prochaineEcheance"> {
  prochaineEcheance: EcheanceClient | null;
  taches: TacheClient[];
}

export interface SuiviClientRepository {
  /** Chantiers appartenant strictement au client. */
  listerChantiers(userId: string): Promise<Omit<ChantierClientResume, "prochaineEcheance">[]>;
  /**
   * Détail d'un chantier : renvoie null si le chantier est absent OU s'il
   * appartient à un autre client — une ressource absente et une ressource
   * interdite se présentent identiquement au demandeur.
   */
  chargerChantier(
    userId: string,
    chantierId: string
  ): Promise<(Omit<ChantierClientDetail, "prochaineEcheance"> & { taches: TacheClient[] }) | null>;
  /** Première tâche payante à venir du chantier, déjà filtrée côté dépôt. */
  prochaineEcheance(chantierId: string): Promise<Omit<EcheanceClient, "joursRestants"> | null>;
}

export interface SuiviClientServiceDependencies {
  repository: SuiviClientRepository;
  now?: () => Date;
}

/** Espace de suivi du client : lecture seule, périmètre strictement personnel. */
export function createSuiviClientService(dependencies: SuiviClientServiceDependencies) {
  const now = dependencies.now ?? (() => new Date());

  function avecJoursRestants(
    echeance: Omit<EcheanceClient, "joursRestants"> | null
  ): EcheanceClient | null {
    if (!echeance) {
      return null;
    }
    // Arrondi plancher : « dans 9 jours » reste vrai toute la journée.
    const joursRestants = Math.floor(
      (echeance.dateDebut.getTime() - now().getTime()) / (24 * 60 * 60 * 1000)
    );
    return { ...echeance, joursRestants };
  }

  async function listerChantiers(userId: string): Promise<ChantierClientResume[]> {
    const chantiers = await dependencies.repository.listerChantiers(userId);
    const avecEcheances = await Promise.all(
      chantiers.map(async (chantier) => ({
        ...chantier,
        prochaineEcheance: avecJoursRestants(
          await dependencies.repository.prochaineEcheance(chantier.id)
        ),
      }))
    );
    return avecEcheances;
  }

  async function chargerChantier(
    userId: string,
    chantierId: string
  ): Promise<ChantierClientDetail> {
    if (!isUuid(chantierId)) {
      // Identifiant malformé : ressource inexistante, sans requête inutile.
      throw new ApiError("INTROUVABLE", "Chantier introuvable.", 404);
    }
    const chantier = await dependencies.repository.chargerChantier(userId, chantierId);
    if (!chantier) {
      throw new ApiError("INTROUVABLE", "Chantier introuvable.", 404);
    }
    return {
      ...chantier,
      prochaineEcheance: avecJoursRestants(
        await dependencies.repository.prochaineEcheance(chantierId)
      ),
    };
  }

  return { listerChantiers, chargerChantier };
}
