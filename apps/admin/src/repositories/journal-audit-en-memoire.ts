import { peut } from "@contracts/permissions";

import { copier } from "@/lib/copier-json";
import { premierProbleme } from "@/lib/premier-probleme";
import { schemaEntreeAudit, schemaEvenementAudit } from "@/schemas/activite";

import { ErreurRepository } from "./erreur-repository";

import type { ActeurAudit } from "@/domaine/activite";
import type { EvenementAudit } from "@/schemas/activite";

/**
 * Journal d'audit append-only.
 *
 * Aucune méthode ne modifie ni ne supprime un événement. La lecture exige
 * `audit.read` ; l'écriture est réservée aux autres magasins, qui fournissent
 * une entrée validée. La signature (identifiant, acteur, date, IP) est posée
 * ici pour qu'aucun appelant ne puisse la falsifier.
 */
export class JournalAuditEnMemoire {
  private readonly evenements: EvenementAudit[];
  private readonly acteur: ActeurAudit;
  private readonly maintenant: () => string;

  constructor(
    source: readonly EvenementAudit[],
    acteur: ActeurAudit,
    maintenant: () => string = () => new Date().toISOString()
  ) {
    this.acteur = acteur;
    this.maintenant = maintenant;
    this.evenements = source.map((candidat, index) => {
      const valide = schemaEvenementAudit.safeParse(candidat);
      if (!valide.success) {
        throw new Error(
          `Événement ${index + 1} invalide : ${premierProbleme(valide.error.issues)}`
        );
      }
      return valide.data;
    });

    this.verifierUnicite();
    this.trier();
  }

  async lister(): Promise<EvenementAudit[]> {
    if (!peut(this.acteur.role, "audit.read")) {
      throw new ErreurRepository("FORBIDDEN", "Votre rôle ne permet pas de consulter le journal.");
    }
    return copier(this.evenements);
  }

  consigner(entree: unknown): EvenementAudit {
    const valide = schemaEntreeAudit.safeParse(entree);
    if (!valide.success) {
      throw new ErreurRepository("VALIDATION_ERROR", premierProbleme(valide.error.issues));
    }

    const evenement: EvenementAudit = {
      ...valide.data,
      id: crypto.randomUUID(),
      acteurId: this.acteur.id,
      acteurNom: this.acteur.nom,
      ip: null,
      creeLe: this.maintenant(),
    };

    this.evenements.unshift(evenement);
    return copier(evenement);
  }

  private trier(): void {
    this.evenements.sort(
      (gauche, droite) => Date.parse(droite.creeLe) - Date.parse(gauche.creeLe)
    );
  }

  private verifierUnicite(): void {
    const identifiants = new Set<string>();
    for (const evenement of this.evenements) {
      if (identifiants.has(evenement.id)) {
        throw new Error(`Deux événements partagent l'identifiant ${evenement.id}.`);
      }
      identifiants.add(evenement.id);
    }
  }
}
