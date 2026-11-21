import { useState } from "react";

import { ChevronDown, ChevronUp } from "lucide-react";

import { Bouton, ConfirmationAction } from "@/components/ui";

import type { CapacitesCategories } from "./capacites";
import type { ActionsCategories } from "./use-categories-ecran";
import type { Categorie } from "@/schemas/categorie";

/**
 * Actions d'une ligne d'arbre (cahier §16).
 *
 * Deux principes gouvernent cette barre, repris des sections :
 *
 * — Aucune action impossible n'est offerte. Un bouton visible qui échoue en
 *   403 apprend à l'opérateur à ne plus croire aux boutons ; ici, ce qui
 *   n'est pas permis n'est pas rendu, et ce qui est buté est désactivé.
 * — Ce qui retire une catégorie du site public se confirme, et la
 *   confirmation énonce la conséquence. Déplacer s'exécute directement :
 *   tout confirmer reviendrait à ne plus rien confirmer.
 */
export interface ActionsCategorieProps {
  categorie: Categorie;
  /** Rang dans la fratrie : le déplacement se désactive aux deux butées. */
  rang: number;
  total: number;
  capacites: CapacitesCategories;
  actions: ActionsCategories;
}

/** Libellé de l'action en cours, pour n'en marquer qu'une seule comme telle. */
type ActionEnCours = "publier" | "depublier" | "archiver" | "deplacer";

export function ActionsCategorie({
  categorie,
  rang,
  total,
  capacites,
  actions,
}: ActionsCategorieProps) {
  const [enCours, setEnCours] = useState<ActionEnCours | null>(null);
  const [confirmation, setConfirmation] = useState<"depublier" | "archiver" | null>(null);

  const occupee = enCours !== null;

  /** Lance une action en marquant cette ligne occupée, puis la libère. */
  async function lancer(nom: ActionEnCours, action: () => Promise<void>): Promise<void> {
    setEnCours(nom);
    try {
      await action();
    } finally {
      setEnCours(null);
    }
  }

  // Une catégorie archivée n'a plus de statut éditorial : aucune action
  // n'aurait de sens, et les proposer laisserait croire qu'un retour en
  // arrière tient dans un clic.
  if (categorie.supprimeLe) {
    return <span className="text-encre-3">—</span>;
  }

  return (
    <div className="flex flex-wrap items-center justify-end gap-1">
      {capacites.deplacer ? (
        <>
          <Bouton
            variante="discret"
            taille="petit"
            className="px-1.5"
            aria-label={`Monter « ${categorie.nom} »`}
            title="Monter d'un rang"
            disabled={occupee || rang === 0}
            onClick={() => void lancer("deplacer", () => actions.deplacer(categorie, -1))}
          >
            <ChevronUp aria-hidden="true" className="size-4" strokeWidth={2} />
          </Bouton>

          <Bouton
            variante="discret"
            taille="petit"
            className="px-1.5"
            aria-label={`Descendre « ${categorie.nom} »`}
            title="Descendre d'un rang"
            disabled={occupee || rang === total - 1}
            onClick={() => void lancer("deplacer", () => actions.deplacer(categorie, 1))}
          >
            <ChevronDown aria-hidden="true" className="size-4" strokeWidth={2} />
          </Bouton>
        </>
      ) : null}

      {capacites.publier ? (
        categorie.publie ? (
          <Bouton
            variante="secondaire"
            taille="petit"
            disabled={occupee}
            chargement={enCours === "depublier"}
            onClick={() => setConfirmation("depublier")}
          >
            Dépublier
          </Bouton>
        ) : (
          <Bouton
            variante="primaire"
            taille="petit"
            disabled={occupee}
            chargement={enCours === "publier"}
            onClick={() => void lancer("publier", () => actions.publier(categorie))}
          >
            Publier
          </Bouton>
        )
      ) : null}

      {capacites.archiver ? (
        <Bouton
          variante="discret"
          taille="petit"
          disabled={occupee}
          onClick={() => setConfirmation("archiver")}
        >
          Archiver
        </Bouton>
      ) : null}

      {confirmation === "depublier" ? (
        <ConfirmationAction
          titre={`Dépublier « ${categorie.nom} » ?`}
          consequence="La catégorie ne sera plus publiée : elle et ses descendantes ne seront plus proposées sur le site public. Les données sont conservées : la republier les rendra de nouveau publiables."
          libelleConfirmer="Confirmer la dépublication"
          onConfirmer={() => {
            setConfirmation(null);
            void lancer("depublier", () => actions.depublier(categorie));
          }}
          onFermer={() => setConfirmation(null)}
        />
      ) : null}

      {confirmation === "archiver" ? (
        <ConfirmationAction
          titre={`Archiver « ${categorie.nom} » ?`}
          consequence="La catégorie ne sera plus publiée et restera archivée. Ses filles disparaissent de l'arbre et elle reste consultable ; aucune restauration n'est proposée."
          libelleConfirmer="Confirmer l'archivage"
          ton="danger"
          onConfirmer={() => {
            setConfirmation(null);
            void lancer("archiver", () => actions.archiver(categorie));
          }}
          onFermer={() => setConfirmation(null)}
        />
      ) : null}
    </div>
  );
}
