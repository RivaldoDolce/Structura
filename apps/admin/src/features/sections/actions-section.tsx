import { useState } from "react";

import { ChevronDown, ChevronUp } from "lucide-react";

import { Bouton } from "@/components/ui";

import { ConfirmationAction } from "./confirmation-action";

import type { CapacitesSections } from "./capacites";
import type { ActionsSections } from "./use-sections-ecran";
import type { SectionMetier } from "@/schemas/section";

/**
 * Actions d'une ligne de section (cahier §15.1).
 *
 * Deux principes gouvernent cette cellule :
 *
 * — Aucune action impossible n'est offerte. Un bouton visible qui échoue en
 *   403 apprend à l'opérateur à ne plus croire aux boutons ; ici, ce qui n'est
 *   pas permis n'est pas rendu.
 * — Ce qui retire une page du site public se confirme, et la confirmation
 *   énonce la conséquence. Ce qui se contente de changer un état interne
 *   (activer, déplacer) s'exécute directement : tout confirmer reviendrait à
 *   ne plus rien confirmer.
 */
export interface ActionsSectionProps {
  section: SectionMetier;
  /** Rang de la ligne : le déplacement se désactive aux deux butées. */
  rang: number;
  total: number;
  capacites: CapacitesSections;
  actions: ActionsSections;
}

/** Libellé de l'action en cours, pour n'en marquer qu'une seule comme telle. */
type ActionEnCours = "publier" | "depublier" | "activer" | "desactiver" | "archiver" | "deplacer";

export function ActionsSection({ section, rang, total, capacites, actions }: ActionsSectionProps) {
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

  // Une section archivée n'a plus de statut éditorial : aucune action n'aurait
  // de sens, et les proposer laisserait croire qu'un retour en arrière tient
  // dans un clic.
  if (section.supprimeLe) {
    return <span className="text-encre-3">—</span>;
  }

  return (
    <div className="flex items-center justify-end gap-1">
      {capacites.deplacer ? (
        <>
          <Bouton
            variante="discret"
            taille="petit"
            className="px-1.5"
            aria-label={`Monter « ${section.nom} »`}
            title="Monter d'un rang"
            disabled={occupee || rang === 0}
            onClick={() => void lancer("deplacer", () => actions.deplacer(section, -1))}
          >
            <ChevronUp aria-hidden="true" className="size-4" strokeWidth={2} />
          </Bouton>

          <Bouton
            variante="discret"
            taille="petit"
            className="px-1.5"
            aria-label={`Descendre « ${section.nom} »`}
            title="Descendre d'un rang"
            disabled={occupee || rang === total - 1}
            onClick={() => void lancer("deplacer", () => actions.deplacer(section, 1))}
          >
            <ChevronDown aria-hidden="true" className="size-4" strokeWidth={2} />
          </Bouton>
        </>
      ) : null}

      {capacites.publier ? (
        section.publie ? (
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
            onClick={() => void lancer("publier", () => actions.publier(section))}
          >
            Publier
          </Bouton>
        )
      ) : null}

      {capacites.activer ? (
        <Bouton
          variante="discret"
          taille="petit"
          disabled={occupee}
          chargement={enCours === "activer" || enCours === "desactiver"}
          onClick={() =>
            void lancer(section.actif ? "desactiver" : "activer", () =>
              actions.basculerActif(section)
            )
          }
        >
          {section.actif ? "Désactiver" : "Activer"}
        </Bouton>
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
          titre={`Dépublier « ${section.nom} » ?`}
          consequence="La section et ses contenus sortiront du site public immédiatement. Les données sont conservées : la republier les rendra visibles."
          libelleConfirmer="Confirmer la dépublication"
          onConfirmer={() => {
            setConfirmation(null);
            void lancer("depublier", () => actions.depublier(section));
          }}
          onFermer={() => setConfirmation(null)}
        />
      ) : null}

      {confirmation === "archiver" ? (
        <ConfirmationAction
          titre={`Archiver « ${section.nom} » ?`}
          consequence="La section quittera le site public et l'ensemble des écrans. Elle reste consultable dans les données, mais n'est plus publiable tant qu'elle n'a pas été restaurée."
          libelleConfirmer="Confirmer l'archivage"
          ton="danger"
          onConfirmer={() => {
            setConfirmation(null);
            void lancer("archiver", () => actions.archiver(section));
          }}
          onFermer={() => setConfirmation(null)}
        />
      ) : null}
    </div>
  );
}
