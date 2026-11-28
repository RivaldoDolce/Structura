import { useState } from "react";

import { Bouton, Panneau } from "@/components/ui";
import { formatDate } from "@/lib/formatage";

import { ActionsTache } from "./actions-tache";
import { BadgePrioriteTache } from "./badge-priorite-tache";
import { BadgeStatutTache } from "./badge-statut-tache";
import { DialogueTache } from "./dialogue-tache";

import type { CapacitesChantiers } from "./capacites";
import type { ActionsDossierChantier } from "./use-dossier-chantier";
import type { Tache } from "@/schemas/chantier";

export interface TableTachesProps {
  taches: Tache[];
  capacites: CapacitesChantiers;
  actions: ActionsDossierChantier;
}

/**
 * Planning des tâches du chantier.
 *
 * Les tâches closes restent visibles : elles racontent l’avancement réel. Les
 * actions de statut vivent dans la ligne, le formulaire ne porte jamais le
 * statut.
 */
export function TableTaches({ taches, capacites, actions }: TableTachesProps) {
  const [creation, setCreation] = useState(false);
  const [edition, setEdition] = useState<Tache | null>(null);

  return (
    <>
      <Panneau>
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div>
            <h2 className="text-encre text-sm font-semibold tracking-tight">
              Tâches
            </h2>
            <p className="text-encre-3 mt-0.5 text-xs tabular-nums">
              {`${taches.length} ${taches.length > 1 ? "tâches planifiées" : "tâche planifiée"}`}
            </p>
          </div>

          {capacites.creerTache ? (
            <Bouton
              variante="secondaire"
              taille="petit"
              onClick={() => setCreation(true)}
            >
              Nouvelle tâche
            </Bouton>
          ) : null}
        </div>

        {taches.length === 0 ? (
          <p className="text-encre-2 px-4 py-6 text-sm">
            Aucune tâche planifiée. La première tâche ouvre le planning du
            chantier.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <caption className="sr-only">
                Tâches du chantier, dans l’ordre d’exécution
              </caption>
              <thead>
                <tr className="border-ligne border-b text-left">
                  <EnTete>Tâche</EnTete>
                  <EnTete>Priorité</EnTete>
                  <EnTete>Statut</EnTete>
                  <EnTete>Assigné à</EnTete>
                  <EnTete>Échéance</EnTete>
                  <EnTete aligne="droite">Actions</EnTete>
                </tr>
              </thead>
              <tbody className="divide-ligne divide-y">
                {taches.map((tache) => (
                  <tr key={tache.id} className="border-ligne border-b align-top">
                    <td className="px-4 py-2.5">
                      <p className="text-encre font-medium">{tache.titre}</p>
                      {tache.description ? (
                        <p className="text-encre-3 mt-0.5 max-w-md text-xs text-pretty">
                          {tache.description}
                        </p>
                      ) : null}
                    </td>
                    <td className="px-4 py-2.5">
                      <BadgePrioriteTache priorite={tache.priorite} />
                    </td>
                    <td className="px-4 py-2.5">
                      <BadgeStatutTache statut={tache.statut} />
                    </td>
                    <td className="text-encre-2 px-4 py-2.5">
                      {tache.assigneA ?? "—"}
                    </td>
                    <td className="text-encre-2 px-4 py-2.5 tabular-nums">
                      {tache.dateFin === null ? "—" : formatDate(tache.dateFin)}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <ActionsTache
                        tache={tache}
                        capacites={capacites}
                        actions={actions}
                        onModifier={setEdition}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panneau>

      {creation ? (
        <DialogueTache
          mode="creation"
          onEnregistrer={(saisie) => {
            setCreation(false);
            void actions.creerTache(saisie);
          }}
          onFermer={() => setCreation(false)}
        />
      ) : null}

      {edition ? (
        <DialogueTache
          mode="edition"
          tache={edition}
          onEnregistrer={(saisie) => {
            const tache = edition;
            setEdition(null);
            void actions.modifierTache(tache, saisie);
          }}
          onFermer={() => setEdition(null)}
        />
      ) : null}
    </>
  );
}

function EnTete({ children, aligne }: { children: string; aligne?: "droite" }) {
  return (
    <th
      scope="col"
      className={
        aligne === "droite"
          ? "text-encre-2 px-4 py-2 text-right text-xs font-semibold tracking-wide uppercase"
          : "text-encre-2 px-4 py-2 text-xs font-semibold tracking-wide uppercase"
      }
    >
      {children}
    </th>
  );
}
