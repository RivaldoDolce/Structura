import { useState } from "react";

import { trierProduits } from "@/domaine/ebenisterie";
import { useRessource } from "@/hooks/use-ressource";
import { messageRefusAction } from "@/lib/message-erreur";
import { ErreurRepository, normaliserErreur } from "@/repositories/erreur-repository";

import { capacitesEbenisterie } from "./capacites";

import type { CapacitesEbenisterie } from "./capacites";
import type { RoleKey } from "@contracts/roles";
import type { EtatRessource } from "@/hooks/use-ressource";
import type { AdminRepository } from "@/repositories/admin-repository";
import type { MediaAsset } from "@/schemas/media";
import type { ProduitEbenisterie } from "@/schemas/ebenisterie";

/**
 * État de l'écran du catalogue d'ébénisterie : la lecture, et les mutations qui
 * la suivent.
 *
 * Aucune mutation n'affiche d'optimisme. La ligne ne dit « publié » que si le
 * service l'a dit, et une action refusée ne laisse ni la liste modifiée ni
 * l'opérateur sans explication. Aucune relecture complète après un clic — elle
 * ferait clignoter toute la table — la réponse du service est donc écrite dans
 * la liste.
 *
 * Les médias sont lus avec les produits parce que la table montre les
 * couvertures : une vignette ne peut pas être recomposée à partir d'un
 * identifiant.
 */
export interface DonneesProduits {
  produits: ProduitEbenisterie[];
  medias: MediaAsset[];
}

export interface ActionsProduits {
  publier: (produit: ProduitEbenisterie) => Promise<void>;
  depublier: (produit: ProduitEbenisterie) => Promise<void>;
  archiver: (produit: ProduitEbenisterie) => Promise<void>;
}

interface EtatEcranProduits {
  etat: EtatRessource<DonneesProduits>;
  produits: ProduitEbenisterie[];
  capacites: CapacitesEbenisterie;
  annonce: string | null;
  recharger: () => void;
  actions: ActionsProduits;
}

/** Messages de réussite : ce qui vient de changer, écrit comme il s'est produit. */
const MESSAGES = {
  publier: (titre: string) => `« ${titre} » est publié.`,
  depublier: (titre: string) =>
    `« ${titre} » est repassé en brouillon : il n'est plus publié.`,
  archiver: (titre: string) =>
    `« ${titre} » est archivé : il reste consultable, il n'est plus publiable.`,
} as const;

/** Liste retouchée par une mutation, rattachée à la lecture qui l'a précédée. */
interface Retouche {
  lecture: number;
  donnees: ProduitEbenisterie[];
}

export function useProduitsEcran(
  depot: AdminRepository,
  role: RoleKey
): EtatEcranProduits {
  const [tentative, setTentative] = useState(0);
  const [annonce, setAnnonce] = useState<string | null>(null);
  const [retouche, setRetouche] = useState<Retouche | null>(null);

  const capacites = capacitesEbenisterie(role);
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
            depot.listProduitsEbenisterie(),
            capacites.lireMedias ? depot.listMedias() : Promise.resolve([]),
          ]).then(([produits, medias]) => ({ produits, medias }))
        : Promise.reject(
            new ErreurRepository(
              "FORBIDDEN",
              "Ce rôle n'a pas le droit de lire le catalogue d'ébénisterie."
            )
          ),
    [depot, tentative, autorise, capacites.lireMedias]
  );

  // Une retouche ne vaut que pour la lecture qui l'a précédée : recharger repart
  // de la source, sans risquer de remontrer un état modifié entre-temps.
  const retoucheCourante = retouche && retouche.lecture === tentative ? retouche : null;
  const donnees = etat.statut === "succes" ? etat.donnees : null;
  const produits = donnees === null ? [] : (retoucheCourante?.donnees ?? donnees.produits);

  /** Base de la prochaine retouche : la retouche en cours, sinon la lecture. */
  function base(): ProduitEbenisterie[] {
    return retoucheCourante?.donnees ?? (donnees?.produits ?? []);
  }

  async function executer(
    succes: string,
    action: () => Promise<ProduitEbenisterie>
  ): Promise<void> {
    try {
      const reponse = await action();
      setRetouche((precedente) => {
        const depart =
          precedente && precedente.lecture === tentative
            ? precedente.donnees
            : base();
        return {
          lecture: tentative,
          donnees: trierProduits(remplacerProduit(depart, reponse)),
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
    produits,
    capacites,
    annonce,
    recharger: () => {
      setAnnonce(null);
      setTentative((compteur) => compteur + 1);
    },
    actions: {
      publier: (produit) =>
        executer(MESSAGES.publier(produit.nom), () =>
          depot.publishProduitEbenisterie(produit.id)
        ),
      depublier: (produit) =>
        executer(MESSAGES.depublier(produit.nom), () =>
          depot.unpublishProduitEbenisterie(produit.id)
        ),
      archiver: (produit) =>
        executer(MESSAGES.archiver(produit.nom), () =>
          depot.archiveProduitEbenisterie(produit.id)
        ),
    },
  };
}

/** Une fiche renvoyée par le service remplace la sienne dans la liste affichée. */
function remplacerProduit(
  produits: readonly ProduitEbenisterie[],
  produit: ProduitEbenisterie
): ProduitEbenisterie[] {
  return produits.map((candidat) => (candidat.id === produit.id ? produit : candidat));
}