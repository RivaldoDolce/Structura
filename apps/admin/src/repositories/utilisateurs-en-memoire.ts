import { peut } from "@contracts/permissions";

import { copier } from "@/lib/copier-json";
import { premierProbleme } from "@/lib/premier-probleme";
import {
  messageRefusGestion,
  normaliserTelephone,
  trierUtilisateurs,
  verifierChangementRole,
  verifierModificationIdentite,
  verifierReactivation,
  verifierRevocation,
} from "@/domaine/utilisateurs";
import { schemaIdentifiant } from "@/schemas/base";
import {
  schemaChangementRole,
  schemaSaisieIdentite,
  schemaUtilisateurGestion,
} from "@/schemas/utilisateurs";

import { ErreurRepository } from "./erreur-repository";

import type {
  ActeurUtilisateurs,
  RaisonRefusGestion,
} from "@/domaine/utilisateurs";
import type { UtilisateurGestion } from "@/schemas/utilisateurs";

type PermissionUtilisateur = "users.read" | "users.update" | "users.manageRoles";

/**
 * Annuaire en mémoire, qui rejoue la politique du service.
 *
 * Il valide chaque entrée, vérifie la permission **et** la hiérarchie avant
 * d'écrire. L'écran masque les gestes interdits pour rester lisible ; ce
 * magasin est la barrière qui compte, exactement comme le fera l'API.
 */
export class UtilisateursEnMemoire {
  private readonly utilisateurs: UtilisateurGestion[];
  private readonly acteur: ActeurUtilisateurs;

  constructor(
    source: readonly UtilisateurGestion[],
    acteur: ActeurUtilisateurs
  ) {
    this.acteur = acteur;
    this.utilisateurs = source.map((candidat, index) => {
      const valide = schemaUtilisateurGestion.safeParse(candidat);
      if (!valide.success) {
        throw new Error(
          `Utilisateur ${index + 1} invalide : ${premierProbleme(valide.error.issues)}`
        );
      }
      return valide.data;
    });

    this.verifierUnicite();

    // Une session dit un rôle ; l'annuaire ne peut pas en dire un autre.
    const indexActeur = this.utilisateurs.findIndex(
      (utilisateur) => utilisateur.id === acteur.id
    );
    if (indexActeur >= 0) {
      this.utilisateurs[indexActeur] = {
        ...this.utilisateurs[indexActeur]!,
        role: acteur.role,
      };
    }
  }

  async lister(): Promise<UtilisateurGestion[]> {
    this.exiger("users.read", "Votre rôle ne permet pas de consulter l'annuaire.");
    return copier(trierUtilisateurs(this.utilisateurs));
  }

  async modifierIdentite(
    id: unknown,
    saisie: unknown
  ): Promise<UtilisateurGestion> {
    this.exiger("users.update", "Votre rôle ne permet pas de modifier un compte.");
    const cible = this.trouver(id);
    this.refuser(verifierModificationIdentite(this.acteur, cible));

    const valide = schemaSaisieIdentite.safeParse(saisie);
    if (!valide.success) {
      throw new ErreurRepository("VALIDATION_ERROR", premierProbleme(valide.error.issues));
    }

    return this.remplacer(cible.id, {
      ...cible,
      prenom: valide.data.prenom,
      nom: valide.data.nom,
      telephone: normaliserTelephone(valide.data.telephone),
      pays: valide.data.pays,
      misAJourLe: maintenant(),
    });
  }

  async changerRole(
    id: unknown,
    saisie: unknown
  ): Promise<UtilisateurGestion> {
    this.exiger(
      "users.manageRoles",
      "Votre rôle ne permet pas d'attribuer un rôle."
    );
    const cible = this.trouver(id);

    const valide = schemaChangementRole.safeParse(saisie);
    if (!valide.success) {
      throw new ErreurRepository("VALIDATION_ERROR", premierProbleme(valide.error.issues));
    }

    this.refuser(
      verifierChangementRole(this.acteur, cible, valide.data.role),
      ["COMPTE_REVOQUE"]
    );

    return this.remplacer(cible.id, {
      ...cible,
      role: valide.data.role,
      misAJourLe: maintenant(),
    });
  }

  async revoquer(id: unknown): Promise<UtilisateurGestion> {
    this.exiger("users.update", "Votre rôle ne permet pas de révoquer un compte.");
    const cible = this.trouver(id);
    this.refuser(verifierRevocation(this.acteur, cible), ["DEJA_REVOQUE"]);

    const horodatage = maintenant();
    return this.remplacer(cible.id, {
      ...cible,
      statut: "REVOQUE",
      supprimeLe: horodatage,
      misAJourLe: horodatage,
    });
  }

  async reactiver(id: unknown): Promise<UtilisateurGestion> {
    this.exiger("users.update", "Votre rôle ne permet pas de réactiver un compte.");
    const cible = this.trouver(id);
    this.refuser(verifierReactivation(this.acteur, cible), ["DEJA_ACTIF"]);

    return this.remplacer(cible.id, {
      ...cible,
      statut: cible.emailVerifieLe === null ? "INVITE" : "ACTIF",
      supprimeLe: null,
      misAJourLe: maintenant(),
    });
  }

  private remplacer(id: string, suivant: UtilisateurGestion): UtilisateurGestion {
    const index = this.utilisateurs.findIndex((utilisateur) => utilisateur.id === id);
    this.utilisateurs[index] = suivant;
    return copier(suivant);
  }

  private trouver(id: unknown): UtilisateurGestion {
    const valide = schemaIdentifiant.safeParse(id);
    if (!valide.success) {
      throw new ErreurRepository("NOT_FOUND", "Utilisateur introuvable.");
    }
    const cible = this.utilisateurs.find(
      (utilisateur) => utilisateur.id === valide.data
    );
    if (!cible) {
      throw new ErreurRepository("NOT_FOUND", "Utilisateur introuvable.");
    }
    return cible;
  }

  private exiger(permission: PermissionUtilisateur, message: string): void {
    if (!peut(this.acteur.role, permission)) {
      throw new ErreurRepository("FORBIDDEN", message);
    }
  }

  private refuser(
    raison: RaisonRefusGestion | null,
    conflits: readonly RaisonRefusGestion[] = []
  ): void {
    if (raison === null) {
      return;
    }
    throw new ErreurRepository(
      conflits.includes(raison) ? "CONFLICT" : "FORBIDDEN",
      messageRefusGestion(raison)
    );
  }

  private verifierUnicite(): void {
    const identifiants = new Set<string>();
    const adresses = new Set<string>();

    for (const utilisateur of this.utilisateurs) {
      if (identifiants.has(utilisateur.id)) {
        throw new Error(
          `Deux utilisateurs partagent l'identifiant ${utilisateur.id}.`
        );
      }
      identifiants.add(utilisateur.id);

      const adresse = utilisateur.email.toLocaleLowerCase("fr");
      if (adresses.has(adresse)) {
        throw new Error(
          `Deux utilisateurs partagent l'adresse ${utilisateur.email}.`
        );
      }
      adresses.add(adresse);
    }
  }
}

function maintenant(): string {
  return new Date().toISOString();
}
