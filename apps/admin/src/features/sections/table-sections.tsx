import { Link, useNavigate } from "react-router-dom";

import { Badge, Bouton, Panneau } from "@/components/ui";
import { cn } from "@/lib/cn";
import { formatDate } from "@/lib/formatage";
import { cheminAdmin } from "@/navigation/chemins";

import { ActionsSection } from "./actions-section";

import type { CapacitesSections } from "./capacites";
import type { ActionsSections } from "./use-sections-ecran";
import type { SectionMetier } from "@/schemas/section";

/**
 * Table dense des sections (cahier §15.1).
 *
 * C'est une file de travail, pas une vitrine : on y compare des lignes, donc
 * chaque colonne répond à une question que l'opérateur se pose avant d'agir —
 * à quelle place, publiée ou non, visible dans la navigation, et garnie de
 * combien de catégories et de contenus.
 *
 * Le statut est écrit en toutes lettres : la couleur le confirme, elle ne le
 * porte jamais seule.
 */
export interface TableSectionsProps {
  sections: SectionMetier[];
  capacites: CapacitesSections;
  actions: ActionsSections;
  /** Faux quand aucune action n'est permise : la colonne n'a alors pas lieu d'être. */
  colonneActions: boolean;
  /** Vrai quand le rôle peut ouvrir l'arbre des catégories d'une section. */
  peutVoirCategories: boolean;
}

export function TableSections({
  sections,
  capacites,
  actions,
  colonneActions,
  peutVoirCategories,
}: TableSectionsProps) {
  const naviguer = useNavigate();

  return (
    <Panneau>
      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <h2 className="text-encre text-sm font-semibold tracking-tight">Liste des sections</h2>
        {capacites.creer ? (
          <Bouton
            variante="primaire"
            taille="petit"
            onClick={() => naviguer(cheminAdmin("/structure/sections/nouvelle"))}
          >
            Nouvelle section
          </Bouton>
        ) : null}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <caption className="sr-only">
            Sections du site public, dans leur ordre d'affichage
          </caption>

          <thead>
            <tr className="border-ligne border-b text-left">
              <EnTete>Ordre</EnTete>
              <EnTete>Section</EnTete>
              <EnTete>Statut</EnTete>
              <EnTete>Navigation</EnTete>
              <EnTete aligne="droite">Catégories</EnTete>
              <EnTete aligne="droite">Contenus</EnTete>
              <EnTete>Dernière modification</EnTete>
              {colonneActions ? <EnTete aligne="droite">Actions</EnTete> : null}
            </tr>
          </thead>

          <tbody className="divide-ligne divide-y">
            {sections.map((section, rang) => (
              <tr key={section.id} className="align-middle">
                <td className="text-encre-2 px-4 py-2.5 tabular-nums">{section.ordre}</td>

                <td className="px-4 py-2.5">
                  <span className="text-encre font-medium">{section.nom}</span>
                  <span className="text-encre-3 ml-2 font-mono text-xs">{section.code}</span>
                </td>

                <td className="px-4 py-2.5">
                  <StatutSection section={section} />
                </td>

                <td className="text-encre-2 px-4 py-2.5">{decrireNavigation(section)}</td>

                <td className="px-4 py-2.5 text-right">
                  {peutVoirCategories ? (
                    <Link
                      to={cheminAdmin(`/structure/sections/${section.id}/categories`)}
                      aria-label={`Voir les catégories de « ${section.nom} »`}
                      className="text-encre underline-offset-2 hover:underline focus-visible:underline tabular-nums"
                    >
                      {section.nbCategories}
                    </Link>
                  ) : (
                    <span className="text-encre tabular-nums">{section.nbCategories}</span>
                  )}
                </td>

                <td className="text-encre px-4 py-2.5 text-right tabular-nums">
                  {section.nbContenus}
                </td>

                <td className="text-encre-2 px-4 py-2.5 tabular-nums">
                  {formatDate(section.misAJourLe)}
                </td>

                {colonneActions ? (
                  <td className="px-4 py-2.5">
                    <div className="flex items-center justify-end gap-1">
                      {capacites.modifier && !section.supprimeLe ? (
                        <Bouton
                          variante="discret"
                          taille="petit"
                          onClick={() => naviguer(cheminAdmin(`/structure/sections/${section.id}`))}
                          aria-label={`Modifier « ${section.nom} »`}
                        >
                          Modifier
                        </Bouton>
                      ) : null}
                      <ActionsSection
                        section={section}
                        rang={rang}
                        total={sections.length}
                        capacites={capacites}
                        actions={actions}
                      />
                    </div>
                  </td>
                ) : null}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panneau>
  );
}

function EnTete({ children, aligne }: { children: string; aligne?: "droite" }) {
  return (
    <th
      scope="col"
      className={cn(
        "text-encre-2 px-4 py-2 text-xs font-semibold tracking-wide uppercase",
        aligne === "droite" && "text-right"
      )}
    >
      {children}
    </th>
  );
}

/** Le statut éditorial, écrit : la couleur ne fait que le confirmer. */
function StatutSection({ section }: { section: SectionMetier }) {
  if (section.supprimeLe) {
    return <Badge ton="neutre">Archivée</Badge>;
  }
  return section.publie ? (
    <Badge ton="succes">Publié</Badge>
  ) : (
    <Badge ton="attention">Brouillon</Badge>
  );
}

/**
 * Apparition dans la navigation (cahier §11.2).
 *
 * Un « non » sec ferait croire à une panne : quand la section existe et est
 * publiée mais reste absente du menu, l'écran dit laquelle des trois
 * conditions manque.
 */
function decrireNavigation(section: SectionMetier): string {
  if (!section.actif) {
    return "Non — section inactive";
  }
  if (!section.afficherDansNavigation) {
    return "Non — masquée volontairement";
  }
  return "Oui";
}
