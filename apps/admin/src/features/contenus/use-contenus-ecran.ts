import { useState } from "react";

import { peut } from "@contracts/permissions";

import { trierContenus } from "@/domaine/contenu";
import { useRessource } from "@/hooks/use-ressource";
import { messageRefusAction } from "@/lib/message-erreur";
import { ErreurRepository, normaliserErreur } from "@/repositories/erreur-repository";

import { chargerReferences } from "@/features/references-editoriales";

import type { RoleKey } from "@contracts/roles";
import type { EtatRessource } from "@/hooks/use-ressource";
import type { AdminRepository } from "@/repositories/admin-repository";
import type { Contenu } from "@/schemas/contenu";
import type { ReferencesEditoriales } from "@/features/references-editoriales";

/**
 * État de l'écran des contenus : la lecture, et les mutations qui la suivent.
 *
 * Même discipline que les sections et la médiathèque : aucune mutation
 * n'affiche d'optimisme. La ligne ne dit « publié » que si le service l'a dit,
 * et une action refusée ne laisse ni la liste modifiée ni l'opérateur sans
 * explication. Aucune relecture complète après un clic — elle ferait clignoter
 * toute la table — la réponse du service est donc écrite dans la liste.
 *
 * Le référentiel (sections, catégories) est chargé en même temps que les
 * contenus : deux requêtes parallèles, un seul état de chargement.
 */
export interface DonneesContenus {
  contenus: Contenu[];
  references: ReferencesEditoriales;
}

export interface ActionsContenus {
  publier: (contenu: Contenu) => Promise<void>;
  depublier: (contenu: Contenu) => Promise<void>;
  archiver: (contenu: Contenu) => Promise<void>;
}

interface EtatEcranContenus {
  etat: EtatRessource<DonneesContenus>;
  contenus: Contenu[];
  annonce: string | null;
  recharger: () => void;
  actions: ActionsContenus;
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
  donnees: Contenu[];
}

export function useContenusEcran(depot: AdminRepository, role: RoleKey): EtatEcranContenus {
  const [tentative, setTentative] = useState(0);
  const [annonce, setAnnonce] = useState<string | null>(null);
  const [retouche, setRetouche] = useState<Retouche | null>(null);

  const autorise = peut(role, "content.read");

  /**
   * Le refus est produit ici, sans appeler le service : un rôle qui n'a pas le
   * droit de lire n'obtiendrait qu'un 403 en échange d'un aller-retour. L'état
   * produit est celui de la machine commune, donc identique à celui d'un refus
   * venu du serveur en Phase 6.
   */
  const etat = useRessource(
    () =>
      autorise
        ? Promise.all([depot.listContenus(), chargerReferences(depot)]).then(
            ([contenus, references]) => ({ contenus, references })
          )
        : Promise.reject(
            new ErreurRepository("FORBIDDEN", "Ce rôle n'a pas le droit de lire les contenus.")
          ),
    [depot, tentative, autorise]
  );

  // Une retouche ne vaut que pour la lecture qui l'a précédée : recharger repart
  // de la source, sans risquer de remontrer un état modifié entre-temps.
  const retoucheCourante = retouche && retouche.lecture === tentative ? retouche : null;
  const donnees = etat.statut === "succes" ? etat.donnees : null;
  const contenus = donnees === null ? [] : (retoucheCourante?.donnees ?? donnees.contenus);

  /** Base de la prochaine retouche : la retouche en cours, sinon la lecture. */
  function base(): Contenu[] {
    return retoucheCourante?.donnees ?? (donnees?.contenus ?? []);
  }

  async function executer(succes: string, action: () => Promise<Contenu>): Promise<void> {
    try {
      const reponse = await action();
      setRetouche((precedente) => {
        const depart = precedente && precedente.lecture === tentative ? precedente.donnees : base();
        return {
          lecture: tentative,
          donnees: trierContenus(remplacerContenu(depart, reponse)),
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
    contenus,
    annonce,
    recharger: () => {
      setAnnonce(null);
      setTentative((compteur) => compteur + 1);
    },
    actions: {
      publier: (contenu) =>
        executer(MESSAGES.publier(contenu.titre), () => depot.publishContenu(contenu.id)),
      depublier: (contenu) =>
        executer(MESSAGES.depublier(contenu.titre), () => depot.unpublishContenu(contenu.id)),
      archiver: (contenu) =>
        executer(MESSAGES.archiver(contenu.titre), () => depot.archiveContenu(contenu.id)),
    },
  };
}

/** Une fiche renvoyée par le service remplace la sienne dans la liste affichée. */
function remplacerContenu(contenus: readonly Contenu[], contenu: Contenu): Contenu[] {
  return contenus.map((candidat) => (candidat.id === contenu.id ? contenu : candidat));
}
