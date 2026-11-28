import { useState } from "react";

import { ExternalLink } from "lucide-react";

import { Bouton, Panneau } from "@/components/ui";
import {
  LIBELLES_CATEGORIES_DEPENSE,
  totalDepenses,
} from "@/domaine/chantiers";
import { formatDate, formatFcfa } from "@/lib/formatage";

import { DialogueDepense } from "./dialogue-depense";

import type { ActionsDossierChantier } from "./use-dossier-chantier";
import type { DepenseChantier } from "@/schemas/chantier";

export interface DepensesChantierProps {
  depenses: DepenseChantier[];
  actions: ActionsDossierChantier;
}

/**
 * Dépenses du chantier.
 *
 * Section réservée à `chantiers.finance` : elle n’est pas rendue pour un chef
 * de projet, même sur son propre chantier. Le total est recalculé à partir des
 * lignes, il n’est jamais saisi.
 */
export function DepensesChantier({ depenses, actions }: DepensesChantierProps) {
  const [ajout, setAjout] = useState(false);
  const total = totalDepenses(depenses);

  return (
    <>
      <Panneau>
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div>
            <h2 className="text-encre text-sm font-semibold tracking-tight">
              Dépenses
            </h2>
            <p className="text-encre-3 mt-0.5 text-xs tabular-nums">
              {`${depenses.length} lignes — ${formatFcfa(total)}`}
            </p>
          </div>

          <Bouton
            variante="secondaire"
            taille="petit"
            onClick={() => setAjout(true)}
          >
            Ajouter une dépense
          </Bouton>
        </div>

        {depenses.length === 0 ? (
          <p className="text-encre-2 px-4 py-6 text-sm">
            Aucune dépense enregistrée sur ce chantier.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <caption className="sr-only">
                Dépenses du chantier, de la plus récente à la plus ancienne
              </caption>
              <thead>
                <tr className="border-ligne border-b text-left">
                  <EnTete>Date</EnTete>
                  <EnTete>Libellé</EnTete>
                  <EnTete>Catégorie</EnTete>
                  <EnTete>Justificatif</EnTete>
                  <EnTete aligne="droite">Montant</EnTete>
                </tr>
              </thead>
              <tbody className="divide-ligne divide-y">
                {depenses.map((depense) => (
                  <tr key={depense.id} className="border-ligne border-b">
                    <td className="text-encre-2 px-4 py-2.5 tabular-nums">
                      {formatDate(depense.dateDepense)}
                    </td>
                    <td className="text-encre px-4 py-2.5 font-medium">
                      {depense.libelle}
                    </td>
                    <td className="text-encre-2 px-4 py-2.5">
                      {LIBELLES_CATEGORIES_DEPENSE[depense.categorie]}
                    </td>
                    <td className="px-4 py-2.5">
                      {depense.justificatifUrl === null ? (
                        <span className="text-encre-3">—</span>
                      ) : (
                        <a
                          href={depense.justificatifUrl}
                          target="_blank"
                          rel="noreferrer noopener"
                          className="text-accent inline-flex items-center gap-1 text-xs font-medium hover:underline"
                        >
                          Ouvrir
                          <ExternalLink
                            aria-hidden="true"
                            className="size-3"
                            strokeWidth={1.75}
                          />
                        </a>
                      )}
                    </td>
                    <td className="text-encre px-4 py-2.5 text-right tabular-nums">
                      {formatFcfa(depense.montantFcfa)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-ligne border-t">
                  <td colSpan={4} className="text-encre-2 px-4 py-2.5 text-right text-xs font-semibold uppercase">
                    Total
                  </td>
                  <td className="text-encre px-4 py-2.5 text-right font-semibold tabular-nums">
                    {formatFcfa(total)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </Panneau>

      {ajout ? (
        <DialogueDepense
          onEnregistrer={(saisie) => {
            setAjout(false);
            void actions.ajouterDepense(saisie);
          }}
          onFermer={() => setAjout(false)}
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
