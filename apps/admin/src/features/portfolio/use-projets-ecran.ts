import { useState } from "react";

import { trierProjets } from "@/domaine/portfolio";
import { chargerReferences } from "@/features/references-editoriales";
import { useRessource } from "@/hooks/use-ressource";
import { messageRefusAction } from "@/lib/message-erreur";
import { ErreurRepository, normaliserErreur } from "@/repositories/erreur-repository";

import { capacitesPortfolio } from "./capacites";

import type { CapacitesPortfolio } from "./capacites";
import type { RoleKey } from "@contracts/roles";
import type { ReferencesEditoriales } from "@/features/references-editoriales";
import type { EtatRessource } from "@/hooks/use-ressource";
import type { AdminRepository } from "@/repositories/admin-repository";
import type { MediaAsset } from "@/schemas/media";
import type { ProjetPortfolio } from "@/schemas/portfolio";

/**
 * État de l'écran du portfolio : la lecture, et les mutations qui la suivent.
 *
 * Même discipline que les contenus : aucune mutation n'affiche d'optimisme. La
 * ligne ne dit « publié » que si le service l'a dit, et une action refusée ne
 * laisse ni la liste modifiée ni l'opérateur sans explication. Aucune relecture
 * complète après un clic — elle ferait clignoter toute la table — la réponse du
 * service est donc écrite dans la liste.
 *
 * Les médias sont lus avec les projets parce que la table montre les
 * couvertures : une vignette ne peut pas être recomposée à partir d'un
 * identifiant. Le référentiel (sections, catégories) est chargé en parallèle.
 */
export interface DonneesProjets {
  projets: ProjetPortfolio[];
  references: ReferencesEditoriales;
  medias: MediaAsset[];
}

export interface ActionsProjets {
  publier: (projet: ProjetPortfolio) => Promise<void>;
  depublier: (projet: ProjetPortfolio) => Promise<void>;
  archiver: (projet: ProjetPortfolio) => Promise<void>;
}

interface EtatEcranProjets {
  etat: EtatRessource<DonneesProjets>;
  projets: ProjetPortfolio[];
  capacites: CapacitesPortfolio;
  annonce: string | null;
  recharger: () => void;
  actions: ActionsProjets;
}

/** Messages de réussite : ce qui vient de changer, écrit comme il s'est produit. */
const MESSAGES = {
  publier: (titre: string) => `« ${titre} » est publié.`,
  depublier: (titre: string) => `« ${titre} » est repassé en brouillon : il n'est plus publié.`,
  archiver: (titre: string) =>
    `« ${titre} » est archivé : il reste consultable, il n'est plus publiable.`,
} as const;

/** Liste retouchée par une mutation, rattachée à la lecture qui l'a précédée. */
interface Retouche {
  lecture: number;
  donnees: ProjetPortfolio[];
}

export function useProjetsEcran(depot: AdminRepository, role: RoleKey): EtatEcranProjets {
  const [tentative, setTentative] = useState(0);
  const [annonce, setAnnonce] = useState<string | null>(null);
  const [retouche, setRetouche] = useState<Retouche | null>(null);

  const capacites = capacitesPortfolio(role);
  const autorise = capacites.lire;

  /**
   * Le refus est produit ici, sans appeler le service : un rôle qui n'a pas le
   * droit de lire n'obtiendrait qu'un 403 en échange d'un aller-retour. L'état
   * produit est celui de la machine commune, donc identique à celui d'un refus
   * venu du serveur en Phase 6.
   */
  const etat = useRessource(
    () =>
      autorise
        ? Promise.all([
            depot.listProjetsPortfolio(),
            chargerReferences(depot),
            capacites.lireMedias ? depot.listMedias() : Promise.resolve([]),
          ]).then(([projets, references, medias]) => ({ projets, references, medias }))
        : Promise.reject(
            new ErreurRepository("FORBIDDEN", "Ce rôle n'a pas le droit de lire le portfolio.")
          ),
    [depot, tentative, autorise, capacites.lireMedias]
  );

  // Une retouche ne vaut que pour la lecture qui l'a précédée : recharger repart
  // de la source, sans risquer de remontrer un état modifié entre-temps.
  const retoucheCourante = retouche && retouche.lecture === tentative ? retouche : null;
  const donnees = etat.statut === "succes" ? etat.donnees : null;
  const projets = donnees === null ? [] : (retoucheCourante?.donnees ?? donnees.projets);

  /** Base de la prochaine retouche : la retouche en cours, sinon la lecture. */
  function base(): ProjetPortfolio[] {
    return retoucheCourante?.donnees ?? (donnees?.projets ?? []);
  }

  async function executer(succes: string, action: () => Promise<ProjetPortfolio>): Promise<void> {
    try {
      const reponse = await action();
      setRetouche((precedente) => {
        const depart = precedente && precedente.lecture === tentative ? precedente.donnees : base();
        return {
          lecture: tentative,
          donnees: trierProjets(remplacerProjet(depart, reponse)),
        };
      });
      setAnnonce(succes);
    } catch (cause) {
      // Un refus n'est pas une panne : il ne doit pas ressembler à une
      // réussite silencieuse, ni effacer la table que l'opérateur regarde.
      setAnnonce(messageRefusAction(normaliserErreur(cause)));
    }
  }

  return {
    etat,
    projets,
    capacites,
    annonce,
    recharger: () => {
      setAnnonce(null);
      setTentative((compteur) => compteur + 1);
    },
    actions: {
      publier: (projet) =>
        executer(MESSAGES.publier(projet.titre), () => depot.publishProjetPortfolio(projet.id)),
      depublier: (projet) =>
        executer(MESSAGES.depublier(projet.titre), () =>
          depot.unpublishProjetPortfolio(projet.id)
        ),
      archiver: (projet) =>
        executer(MESSAGES.archiver(projet.titre), () => depot.archiveProjetPortfolio(projet.id)),
    },
  };
}

/** Une fiche renvoyée par le service remplace la sienne dans la liste affichée. */
function remplacerProjet(
  projets: readonly ProjetPortfolio[],
  projet: ProjetPortfolio
): ProjetPortfolio[] {
  return projets.map((candidat) => (candidat.id === projet.id ? projet : candidat));
}
