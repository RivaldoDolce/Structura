import { useState } from "react";

import { peut } from "@contracts/permissions";

import { useRessource } from "@/hooks/use-ressource";
import { messageRefusAction } from "@/lib/message-erreur";
import { ErreurRepository, normaliserErreur } from "@/repositories/erreur-repository";

import {
  apresDeplacement,
  fratrieDe,
  remplacerCategorie,
  voisineDeplacee,
} from "./liste-categories";

import type { Sens } from "./liste-categories";
import type { RoleKey } from "@contracts/roles";
import type { EtatRessource } from "@/hooks/use-ressource";
import type { AdminRepository } from "@/repositories/admin-repository";
import type { Categorie } from "@/schemas/categorie";

/**
 * État de l'écran d'une arborescence : la lecture, et les mutations qui la suivent.
 *
 * Toute mutation écrit la réponse du service dans la liste affichée. Deux
 * conséquences voulues : jamais d'affichage optimiste — une ligne ne dit
 * « publiée » que si le service l'a dit — et jamais de relecture complète
 * après chaque clic, qui ferait clignoter l'arbre sous les yeux de
 * l'opérateur.
 */
export interface ActionsCategories {
  publier: (categorie: Categorie) => Promise<void>;
  depublier: (categorie: Categorie) => Promise<void>;
  archiver: (categorie: Categorie) => Promise<void>;
  deplacer: (categorie: Categorie, sens: Sens) => Promise<void>;
}

interface EtatEcranCategories {
  etat: EtatRessource<Categorie[]>;
  categories: Categorie[];
  annonce: string | null;
  recharger: () => void;
  actions: ActionsCategories;
}

/** Message de réussite, dans la langue de l'écran : ce qui vient de changer. */
const MESSAGES = {
  publier: (nom: string) => `Catégorie « ${nom} » publiée.`,
  depublier: (nom: string) =>
    `Catégorie « ${nom} » dépubliée : elle n'apparaît plus sur le site public.`,
  archiver: (nom: string) =>
    `Catégorie « ${nom} » archivée : elle reste consultable, elle n'est plus publiable.`,
  deplacer: (nom: string) => `Catégorie « ${nom} » déplacée.`,
} as const;

/** Liste retouchée par une mutation, rattachée à la lecture qui l'a précédée. */
interface Retouche {
  lecture: number;
  donnees: Categorie[];
}

export function useCategoriesEcran(
  depot: AdminRepository,
  role: RoleKey,
  sectionId: string | null
): EtatEcranCategories {
  const [tentative, setTentative] = useState(0);
  const [annonce, setAnnonce] = useState<string | null>(null);
  const [retouche, setRetouche] = useState<Retouche | null>(null);

  const autorise = peut(role, "categories.read");

  /**
   * Le refus est produit ici, sans appeler le service : un rôle qui n'a pas
   * le droit de lire n'obtiendrait qu'un 403 en échange d'un aller-retour.
   * L'état produit est celui de la machine commune, donc identique à celui
   * d'un refus venu du serveur.
   */
  const etat = useRessource(
    () =>
      autorise && sectionId
        ? depot.listCategories(sectionId)
        : Promise.reject(
            new ErreurRepository("FORBIDDEN", "Ce rôle n'a pas le droit de lire les catégories.")
          ),
    [depot, tentative, autorise, sectionId]
  );

  // Une retouche ne vaut que pour la lecture qui l'a précédée : recharger
  // repart de la source, sans risquer de remontrer une ligne modifiée entre-temps.
  const retoucheCourante = retouche && retouche.lecture === tentative ? retouche : null;
  const categories = etat.statut === "succes" ? (retoucheCourante?.donnees ?? etat.donnees) : [];

  /**
   * Exécute une action, écrit la réponse dans la liste et rend compte.
   * `appliquer` décide comment la réponse rejoint la liste affichée : un
   * remplacement simple le plus souvent, un échange d'ordres pour un
   * déplacement — la voisine qui occupait le rang doit recevoir l'ordre
   * libéré, sinon la fratrie affichée mentirait sur le rang réel.
   */
  async function executer(
    succes: string,
    action: () => Promise<Categorie>,
    appliquer: (liste: Categorie[], reponse: Categorie) => Categorie[] = remplacerCategorie
  ): Promise<void> {
    try {
      const reponse = await action();
      setRetouche((precedente) => {
        const base =
          precedente && precedente.lecture === tentative ? precedente.donnees : categories;
        return { lecture: tentative, donnees: appliquer(base, reponse) };
      });
      setAnnonce(succes);
    } catch (cause) {
      // Un refus n'est pas une panne : il ne doit pas ressembler à une
      // réussite silencieuse, ni effacer l'arbre que l'opérateur regarde.
      setAnnonce(messageRefusAction(normaliserErreur(cause)));
    }
  }

  return {
    etat,
    categories,
    annonce,
    recharger: () => {
      setAnnonce(null);
      setTentative((compteur) => compteur + 1);
    },
    actions: {
      publier: (categorie) =>
        executer(MESSAGES.publier(categorie.nom), () => depot.publishCategorie(categorie.id)),
      depublier: (categorie) =>
        executer(MESSAGES.depublier(categorie.nom), () => depot.unpublishCategorie(categorie.id)),
      archiver: (categorie) =>
        executer(MESSAGES.archiver(categorie.nom), () => depot.archiveCategorie(categorie.id)),
      deplacer: (categorie, sens) => {
        const fratrie = fratrieDe(categorie, categories);
        const rang = fratrie.findIndex((c) => c.id === categorie.id);
        const voisine = voisineDeplacee(fratrie, rang, sens);
        if (!voisine) {
          // Butée de fratrie : les commandes sont neutralisées, on n'arrive pas ici.
          return Promise.resolve();
        }
        const ancienOrdre = categorie.ordre;
        return executer(
          MESSAGES.deplacer(categorie.nom),
          () =>
            depot.moveCategorie(categorie.id, {
              parentId: categorie.parentId,
              ordre: voisine.ordre,
            }),
          (liste, reponse) => apresDeplacement(liste, reponse, ancienOrdre)
        );
      },
    },
  };
}
