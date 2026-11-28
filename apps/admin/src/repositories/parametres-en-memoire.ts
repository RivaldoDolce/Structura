import { peut } from "@contracts/permissions";

import { copier } from "@/lib/copier-json";
import { premierProbleme } from "@/lib/premier-probleme";
import { differencesParametres, parametresEquivalents } from "@/domaine/parametres";
import {
  normaliserParametres,
  schemaParametresPlateforme,
  schemaSaisieParametres,
} from "@/schemas/parametres";

import { ErreurRepository } from "./erreur-repository";

import type { ActeurAudit } from "@/domaine/activite";
import type { EntreeAudit } from "@/schemas/activite";
import type { ParametresPlateforme } from "@/schemas/parametres";

type PermissionParametres = "settings.read" | "settings.update";

/**
 * Paramètres de la plateforme en mémoire.
 *
 * Le singleton est validé une fois à la frontière, puis recopié à chaque
 * lecture. Une écriture identique ne change ni la date ni le journal ; une
 * écriture réelle est signée par l'acteur de la session, jamais par le
 * formulaire.
 */
export class ParametresEnMemoire {
  private parametres: ParametresPlateforme;
  private readonly acteur: ActeurAudit;
  private readonly surEcriture: ((entree: EntreeAudit) => void) | undefined;
  private readonly maintenant: () => string;

  constructor(
    source: ParametresPlateforme,
    acteur: ActeurAudit,
    surEcriture?: (entree: EntreeAudit) => void,
    maintenant: () => string = () => new Date().toISOString()
  ) {
    const valide = schemaParametresPlateforme.safeParse(source);
    if (!valide.success) {
      throw new Error(
        `Paramètres invalides : ${premierProbleme(valide.error.issues)}`
      );
    }
    this.parametres = valide.data;
    this.acteur = acteur;
    this.surEcriture = surEcriture;
    this.maintenant = maintenant;
  }

  async lire(): Promise<ParametresPlateforme> {
    this.exiger("settings.read", "Votre rôle ne permet pas de consulter les paramètres.");
    return copier(this.parametres);
  }

  async enregistrer(saisie: unknown): Promise<ParametresPlateforme> {
    this.exiger("settings.update", "Votre rôle ne permet pas de modifier les paramètres.");

    const valide = schemaSaisieParametres.safeParse(saisie);
    if (!valide.success) {
      throw new ErreurRepository("VALIDATION_ERROR", premierProbleme(valide.error.issues));
    }

    const contenu = normaliserParametres(valide.data);
    if (parametresEquivalents(this.parametres, contenu)) {
      return copier(this.parametres);
    }

    const suivant: ParametresPlateforme = {
      ...contenu,
      misAJourLe: this.maintenant(),
      modifiePar: this.acteur.nom,
    };

    // Le contenu vient d'être validé, mais l'objet complet porte aussi les
    // métadonnées : une seconde validation garantit qu'aucune n'est vide.
    const complet = schemaParametresPlateforme.safeParse(suivant);
    if (!complet.success) {
      throw new ErreurRepository("INTERNAL", "Paramètres incohérents.");
    }

    const difference = differencesParametres(this.parametres, contenu);
    this.parametres = complet.data;

    if (difference !== null) {
      this.surEcriture?.({
        action: "SETTING_CHANGE",
        entite: "Parametre",
        entiteId: null,
        resume: "Paramètres de la plateforme mis à jour",
        ancien: difference.ancien,
        nouveau: difference.nouveau,
      });
    }

    return copier(this.parametres);
  }

  private exiger(permission: PermissionParametres, message: string): void {
    if (!peut(this.acteur.role, permission)) {
      throw new ErreurRepository("FORBIDDEN", message);
    }
  }
}
