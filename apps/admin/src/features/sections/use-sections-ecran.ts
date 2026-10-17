import { useState } from "react";

import { peut } from "@contracts/permissions";

import { useRessource } from "@/hooks/use-ressource";
import { messageRefusAction } from "@/lib/message-erreur";
import { ErreurRepository, normaliserErreur } from "@/repositories/erreur-repository";

import { ordreDeplace, remplacerSection } from "./liste-sections";

import type { Sens } from "./liste-sections";
import type { RoleKey } from "@contracts/roles";
import type { EtatRessource } from "@/hooks/use-ressource";
import type { AdminRepository } from "@/repositories/admin-repository";
import type { SectionMetier } from "@/schemas/section";

/**
 * État de l'écran des sections : la lecture, et les mutations qui la suivent.
 *
 * Toute mutation écrit la réponse du service dans la liste affichée. Deux
 * conséquences voulues : jamais d'affichage optimiste — une ligne ne dit
 * « publiée » que si le service l'a dit — et jamais de relecture complète
 * après chaque clic, qui ferait clignoter la file de travail sous les yeux de
 * l'opérateur.
 */
export interface ActionsSections {
  publier: (section: SectionMetier) => Promise<void>;
  depublier: (section: SectionMetier) => Promise<void>;
  basculerActif: (section: SectionMetier) => Promise<void>;
  archiver: (section: SectionMetier) => Promise<void>;
  deplacer: (section: SectionMetier, sens: Sens) => Promise<void>;
}

interface EtatEcranSections {
  etat: EtatRessource<SectionMetier[]>;
  sections: SectionMetier[];
  annonce: string | null;
  recharger: () => void;
  actions: ActionsSections;
}

/** Message de réussite, dans la langue de l'écran : ce qui vient de changer. */
const MESSAGES = {
  publier: (nom: string) => `Section « ${nom} » publiée.`,
  depublier: (nom: string) =>
    `Section « ${nom} » dépubliée : elle n'apparaît plus sur le site public.`,
  activer: (nom: string) => `Section « ${nom} » activée.`,
  desactiver: (nom: string) =>
    `Section « ${nom} » désactivée : elle ne figure plus dans la navigation.`,
  archiver: (nom: string) =>
    `Section « ${nom} » archivée : elle reste consultable, elle n'est plus publiable.`,
  deplacer: (nom: string) => `Section « ${nom} » déplacée.`,
} as const;

/** Liste retouchée par une mutation, rattachée à la lecture qui l'a précédée. */
interface Retouche {
  lecture: number;
  donnees: SectionMetier[];
}

export function useSectionsEcran(depot: AdminRepository, role: RoleKey): EtatEcranSections {
  const [tentative, setTentative] = useState(0);
  const [annonce, setAnnonce] = useState<string | null>(null);
  const [retouche, setRetouche] = useState<Retouche | null>(null);

  const autorise = peut(role, "sections.read");

  /**
   * Le refus est produit ici, sans appeler le service : un rôle qui n'a pas
   * le droit de lire n'obtiendrait qu'un 403 en échange d'un aller-retour.
   * L'état produit est celui de la machine commune, donc identique à celui
   * d'un refus venu du serveur en Phase 6.
   */
  const etat = useRessource(
    () =>
      autorise
        ? depot.listSections()
        : Promise.reject(
            new ErreurRepository("FORBIDDEN", "Ce rôle n'a pas le droit de lire les sections.")
          ),
    [depot, tentative, autorise]
  );

  // Une retouche ne vaut que pour la lecture qui l'a précédée : recharger
  // repart de la source, sans risquer de remontrer une ligne modifiée entre-temps.
  const retoucheCourante = retouche && retouche.lecture === tentative ? retouche : null;
  const sections = etat.statut === "succes" ? (retoucheCourante?.donnees ?? etat.donnees) : [];

  /** Exécute une action, écrit la réponse dans la liste et rend compte à l'opérateur. */
  async function executer(
    succes: string,
    action: () => Promise<SectionMetier | SectionMetier[]>
  ): Promise<void> {
    try {
      const reponse = await action();
      setRetouche((precedente) => {
        const base = precedente && precedente.lecture === tentative ? precedente.donnees : sections;
        return {
          lecture: tentative,
          donnees: Array.isArray(reponse) ? reponse : remplacerSection(base, reponse),
        };
      });
      setAnnonce(succes);
    } catch (cause) {
      // Un refus n'est pas une panne : il ne doit pas ressembler à une
      // réussite silencieuse, ni effacer la liste que l'opérateur regarde.
      setAnnonce(messageRefusAction(normaliserErreur(cause)));
    }
  }

  return {
    etat,
    sections,
    annonce,
    recharger: () => {
      setAnnonce(null);
      setTentative((compteur) => compteur + 1);
    },
    actions: {
      publier: (section) =>
        executer(MESSAGES.publier(section.nom), () => depot.publishSection(section.id)),
      depublier: (section) =>
        executer(MESSAGES.depublier(section.nom), () => depot.unpublishSection(section.id)),
      basculerActif: (section) =>
        executer(
          section.actif ? MESSAGES.desactiver(section.nom) : MESSAGES.activer(section.nom),
          () => depot.setSectionActive(section.id, !section.actif)
        ),
      archiver: (section) =>
        executer(MESSAGES.archiver(section.nom), () => depot.archiveSection(section.id)),
      deplacer: (section, sens) => {
        const rang = sections.findIndex((candidate) => candidate.id === section.id);
        const ordre = rang < 0 ? null : ordreDeplace(sections, rang, sens);
        if (!ordre) {
          // Butée de liste : les commandes sont neutralisées, on n'arrive pas ici.
          return Promise.resolve();
        }
        return executer(MESSAGES.deplacer(section.nom), () => depot.reorderSections(ordre));
      },
    },
  };
}
