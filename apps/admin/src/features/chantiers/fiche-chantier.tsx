import { useState } from "react";

import { ArrowLeft, ChevronLeft, ChevronRight } from "lucide-react";
import { useNavigate } from "react-router-dom";

import { Bouton, ConfirmationAction, Panneau } from "@/components/ui";
import {
  LIBELLES_PHASES_CHANTIER,
  phasePrecedente,
  phaseSuivante,
} from "@/domaine/chantiers";
import { formatDate, formatFcfa, formatNombre } from "@/lib/formatage";
import { cheminAdmin } from "@/navigation/chemins";

import { BadgePhaseChantier } from "./badge-phase-chantier";
import { DialogueAvancement } from "./dialogue-avancement";
import { BarreAvancement } from "./table-chantiers";

import type { CapacitesChantiers } from "./capacites";
import type { ActionsDossierChantier } from "./use-dossier-chantier";
import type { Chantier } from "@/schemas/chantier";

export interface FicheChantierProps {
  chantier: Chantier;
  capacites: CapacitesChantiers;
  actions: ActionsDossierChantier;
}

type Confirmation = "avancer" | "reculer";

/**
 * En-tête du dossier de chantier et gestes de phase.
 *
 * La phase ne saute pas : les boutons ne proposent que le cran voisin. Le
 * passage à `LIVRAISON` fixe la date de fin réelle côté service : ce n’est pas
 * un champ que l’opérateur peut antidater.
 */
export function FicheChantier({
  chantier,
  capacites,
  actions,
}: FicheChantierProps) {
  const naviguer = useNavigate();
  const [avancement, setAvancement] = useState(false);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);

  const suivante = phaseSuivante(chantier.phase);
  const precedente = phasePrecedente(chantier.phase);
  const peutAgir = capacites.modifierChantier && chantier.phase !== "LIVRAISON";

  return (
    <>
      <div className="mb-4">
        <Bouton
          variante="discret"
          taille="petit"
          icone={<ArrowLeft aria-hidden="true" className="size-3.5" strokeWidth={1.75} />}
          onClick={() => naviguer(cheminAdmin("/chantiers"))}
        >
          Tous les chantiers
        </Bouton>
      </div>

      <header className="mb-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-encre-3 text-xs font-semibold tracking-wide uppercase tabular-nums">
                {chantier.reference}
              </p>
              <BadgePhaseChantier phase={chantier.phase} />
            </div>
            <h1 className="text-encre mt-1 text-2xl leading-tight font-semibold tracking-tight">
              {chantier.titre}
            </h1>
            <p className="text-encre-2 mt-1 text-sm text-pretty">
              {`${chantier.clientNom} — ${chantier.localisation}`}
            </p>
          </div>

          {peutAgir ? (
            <div className="flex flex-wrap items-center gap-2">
              <Bouton
                variante="secondaire"
                taille="petit"
                onClick={() => setAvancement(true)}
              >
                Mettre à jour l’avancement
              </Bouton>

              {precedente === null ? null : (
                <Bouton
                  variante="discret"
                  taille="petit"
                  icone={<ChevronLeft aria-hidden="true" className="size-4" strokeWidth={1.75} />}
                  onClick={() => setConfirmation("reculer")}
                >
                  {`Reculer : ${LIBELLES_PHASES_CHANTIER[precedente]}`}
                </Bouton>
              )}

              {suivante === null ? null : (
                <Bouton
                  variante="primaire"
                  taille="petit"
                  icone={<ChevronRight aria-hidden="true" className="size-4" strokeWidth={1.75} />}
                  onClick={() => setConfirmation("avancer")}
                >
                  {`Avancer : ${LIBELLES_PHASES_CHANTIER[suivante]}`}
                </Bouton>
              )}
            </div>
          ) : null}
        </div>

        <div className="mt-4 max-w-md">
          <BarreAvancement
            valeur={chantier.pourcentageAvancement}
            etiquette={`Avancement de ${chantier.reference}`}
          />
        </div>
      </header>

      <Panneau className="mb-4">
        <dl className="grid grid-cols-2 gap-x-6 gap-y-3 px-4 py-4 sm:grid-cols-3 lg:grid-cols-4">
          <Donnee libelle="Client" valeur={chantier.clientNom} />
          <Donnee
            libelle="Contact"
            valeur={chantier.clientEmail ?? "Non renseigné"}
          />
          <Donnee libelle="Type de projet" valeur={chantier.typeProjet} />
          <Donnee libelle="Localisation" valeur={chantier.localisation} />
          <Donnee
            libelle="Surface"
            valeur={
              chantier.surfaceM2 === null
                ? "—"
                : `${formatNombre(chantier.surfaceM2)} m²`
            }
          />
          <Donnee
            libelle="Niveaux"
            valeur={
              chantier.nbNiveaux === null
                ? "—"
                : formatNombre(chantier.nbNiveaux)
            }
          />
          <Donnee
            libelle="Début"
            valeur={chantier.dateDebut === null ? "—" : formatDate(chantier.dateDebut)}
          />
          <Donnee
            libelle="Fin prévue"
            valeur={
              chantier.dateFinPrevue === null
                ? "—"
                : formatDate(chantier.dateFinPrevue)
            }
          />
          {capacites.voirFinance ? (
            <Donnee
              libelle="Budget suivi"
              valeur={
                chantier.budgetTotal === null
                  ? "—"
                  : formatFcfa(chantier.budgetTotal)
              }
            />
          ) : null}
          {chantier.dateFinReelle === null ? null : (
            <Donnee libelle="Livré le" valeur={formatDate(chantier.dateFinReelle)} />
          )}
        </dl>
      </Panneau>

      {confirmation === "avancer" && suivante !== null ? (
        <ConfirmationAction
          titre={`Passer le chantier en phase « ${LIBELLES_PHASES_CHANTIER[suivante]} » ?`}
          consequence={
            suivante === "LIVRAISON"
              ? "Le chantier sera marqué livré et sa date de fin réelle sera fixée à aujourd’hui. Cette phase est terminale."
              : "L’avancement sera ramené dans les bornes de la nouvelle phase et une entrée sera ajoutée au journal."
          }
          libelleConfirmer="Confirmer le passage"
          ton={suivante === "LIVRAISON" ? "danger" : "primaire"}
          onConfirmer={() => {
            setConfirmation(null);
            void actions.avancerPhase();
          }}
          onFermer={() => setConfirmation(null)}
        />
      ) : null}

      {confirmation === "reculer" && precedente !== null ? (
        <ConfirmationAction
          titre={`Revenir à la phase « ${LIBELLES_PHASES_CHANTIER[precedente]} » ?`}
          consequence="L’avancement sera ramené dans les bornes de la phase précédente et une correction sera inscrite au journal."
          libelleConfirmer="Confirmer le retour"
          ton="danger"
          onConfirmer={() => {
            setConfirmation(null);
            void actions.reculerPhase();
          }}
          onFermer={() => setConfirmation(null)}
        />
      ) : null}

      {avancement ? (
        <DialogueAvancement
          phase={chantier.phase}
          avancementActuel={chantier.pourcentageAvancement}
          onConfirmer={(pourcentage) => {
            setAvancement(false);
            void actions.mettreAJourAvancement(pourcentage);
          }}
          onFermer={() => setAvancement(false)}
        />
      ) : null}
    </>
  );
}

function Donnee({ libelle, valeur }: { libelle: string; valeur: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-encre-3 text-xs font-medium tracking-wide uppercase">
        {libelle}
      </dt>
      <dd className="text-encre mt-0.5 truncate text-sm" title={valeur}>
        {valeur}
      </dd>
    </div>
  );
}
