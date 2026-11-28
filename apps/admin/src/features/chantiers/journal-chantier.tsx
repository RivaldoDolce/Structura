import { useState } from "react";

import { Bouton, Panneau } from "@/components/ui";
import { formatDateHeure } from "@/lib/formatage";

import { DialogueJournal } from "./dialogue-journal";

import type { ActionsDossierChantier } from "./use-dossier-chantier";
import type { EntreeJournal } from "@/schemas/chantier";

export interface JournalChantierProps {
  entrees: EntreeJournal[];
  peutEcrire: boolean;
  actions: ActionsDossierChantier;
}

/**
 * Journal du chantier, du plus récent au plus ancien.
 *
 * Les changements de phase et d’avancement y laissent une trace automatique.
 * L’entrée manuelle est append-only : elle documente, elle ne corrige pas.
 */
export function JournalChantier({
  entrees,
  peutEcrire,
  actions,
}: JournalChantierProps) {
  const [redaction, setRedaction] = useState(false);

  return (
    <>
      <Panneau>
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div>
            <h2 className="text-encre text-sm font-semibold tracking-tight">
              Journal de chantier
            </h2>
            <p className="text-encre-3 mt-0.5 text-xs tabular-nums">
              {`${entrees.length} ${entrees.length > 1 ? "entrées" : "entrée"}, de la plus récente à la plus ancienne`}
            </p>
          </div>

          {peutEcrire ? (
            <Bouton
              variante="secondaire"
              taille="petit"
              onClick={() => setRedaction(true)}
            >
              Ajouter une entrée
            </Bouton>
          ) : null}
        </div>

        {entrees.length === 0 ? (
          <p className="text-encre-2 px-4 py-6 text-sm">
            Le journal est vide. Les changements de phase et d’avancement y
            apparaîtront automatiquement.
          </p>
        ) : (
          <ol className="divide-ligne divide-y">
            {entrees.map((entree) => (
              <li key={entree.id} className="px-4 py-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="text-encre text-sm font-medium">
                    {entree.titre}
                  </h3>
                  <time
                    dateTime={entree.publieLe}
                    className="text-encre-3 text-xs tabular-nums"
                  >
                    {formatDateHeure(entree.publieLe)}
                  </time>
                </div>
                <p className="text-encre-2 mt-1 text-sm whitespace-pre-line text-pretty">
                  {entree.contenu}
                </p>
                <p className="text-encre-3 mt-1.5 text-xs">
                  {`Publié par ${entree.publiePar}`}
                </p>
              </li>
            ))}
          </ol>
        )}
      </Panneau>

      {redaction ? (
        <DialogueJournal
          onEnregistrer={(saisie) => {
            setRedaction(false);
            void actions.ajouterEntreeJournal(saisie);
          }}
          onFermer={() => setRedaction(false)}
        />
      ) : null}
    </>
  );
}
