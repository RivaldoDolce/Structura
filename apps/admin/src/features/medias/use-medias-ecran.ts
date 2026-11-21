import { useState } from "react";

import { peut } from "@contracts/permissions";

import { trierMedias } from "@/domaine/media";
import { useRessource } from "@/hooks/use-ressource";
import { messageRefusAction } from "@/lib/message-erreur";
import { ErreurRepository, normaliserErreur } from "@/repositories/erreur-repository";

import type { RoleKey } from "@contracts/roles";
import type { EtatRessource } from "@/hooks/use-ressource";
import type { AdminRepository } from "@/repositories/admin-repository";
import type { MediaAsset, SaisieEditionMedia, SaisieImportMedia } from "@/schemas/media";

/**
 * État de l'écran des médias : la lecture, et les mutations qui la suivent.
 *
 * Même discipline que l'écran des sections : aucune mutation n'affiche
 * d'optimisme. La grille ne dit « archivé » que si le service l'a dit, et un
 * lot importé n'apparaît que lorsque le dépôt l'a rendu. Aucune relecture
 * complète après un clic — elle ferait clignoter toute la grille — la réponse
 * du service est donc écrite dans la liste affichée.
 */
export interface ActionsMedias {
  importer: (saisies: SaisieImportMedia[]) => Promise<void>;
  enregistrer: (media: MediaAsset, saisie: SaisieEditionMedia) => Promise<void>;
  archiver: (media: MediaAsset) => Promise<void>;
}

interface EtatEcranMedias {
  etat: EtatRessource<MediaAsset[]>;
  medias: MediaAsset[];
  annonce: string | null;
  recharger: () => void;
  actions: ActionsMedias;
}

/** Messages de réussite : ce qui vient de changer, écrit comme il s'est produit. */
const MESSAGES = {
  importer: (nombre: number) =>
    nombre === 1
      ? "1 fichier importé dans la médiathèque."
      : `${nombre} fichiers importés dans la médiathèque.`,
  enregistrer: (nom: string) => `Métadonnées de « ${nom} » enregistrées.`,
  archiver: (nom: string) =>
    `« ${nom} » archivé : il reste consultable, il n'est plus publiable.`,
} as const;

/** Liste retouchée par une mutation, rattachée à la lecture qui l'a précédée. */
interface Retouche {
  lecture: number;
  donnees: MediaAsset[];
}

export function useMediasEcran(depot: AdminRepository, role: RoleKey): EtatEcranMedias {
  const [tentative, setTentative] = useState(0);
  const [annonce, setAnnonce] = useState<string | null>(null);
  const [retouche, setRetouche] = useState<Retouche | null>(null);

  const autorise = peut(role, "media.read");

  /**
   * Le refus est produit ici, sans appeler le service : un rôle qui n'a pas le
   * droit de lire n'obtiendrait qu'un 403 en échange d'un aller-retour. L'état
   * produit est celui de la machine commune, donc identique à celui d'un refus
   * venu du serveur en Phase 6.
   */
  const etat = useRessource(
    () =>
      autorise
        ? depot.listMedias()
        : Promise.reject(
            new ErreurRepository("FORBIDDEN", "Ce rôle n'a pas le droit de lire la médiathèque.")
          ),
    [depot, tentative, autorise]
  );

  // Une retouche ne vaut que pour la lecture qui l'a précédée : recharger repart
  // de la source, sans risquer de remontrer un état modifié entre-temps.
  const retoucheCourante = retouche && retouche.lecture === tentative ? retouche : null;
  const medias = etat.statut === "succes" ? (retoucheCourante?.donnees ?? etat.donnees) : [];

  /** Base de la prochaine retouche : la retouche en cours, sinon la lecture. */
  function base(): MediaAsset[] {
    return retoucheCourante?.donnees ?? (etat.statut === "succes" ? etat.donnees : []);
  }

  async function executer(succes: string, action: () => Promise<MediaAsset | MediaAsset[]>): Promise<void> {
    try {
      const reponse = await action();
      setRetouche((precedente) => {
        const depart = precedente && precedente.lecture === tentative ? precedente.donnees : base();
        return {
          lecture: tentative,
          donnees: Array.isArray(reponse)
            ? trierMedias([...reponse, ...depart])
            : remplacerMedia(depart, reponse),
        };
      });
      setAnnonce(succes);
    } catch (cause) {
      // Un refus n'est pas une panne : il ne doit pas ressembler à une
      // réussite silencieuse, ni effacer la grille que l'opérateur regarde.
      setAnnonce(messageRefusAction(normaliserErreur(cause)));
    }
  }

  return {
    etat,
    medias,
    annonce,
    recharger: () => {
      setAnnonce(null);
      setTentative((compteur) => compteur + 1);
    },
    actions: {
      importer: async (saisies) => {
        if (saisies.length === 0) {
          return;
        }
        await executer(MESSAGES.importer(saisies.length), () => depot.importMedias(saisies));
      },
      enregistrer: (media, saisie) =>
        executer(MESSAGES.enregistrer(media.nomFichier), () => depot.updateMedia(media.id, saisie)),
      archiver: (media) => executer(MESSAGES.archiver(media.nomFichier), () => depot.archiveMedia(media.id)),
    },
  };
}

/** Une fiche renvoyée par le service remplace la sienne dans la liste affichée. */
function remplacerMedia(medias: readonly MediaAsset[], media: MediaAsset): MediaAsset[] {
  return medias.map((candidate) => (candidate.id === media.id ? media : candidate));
}