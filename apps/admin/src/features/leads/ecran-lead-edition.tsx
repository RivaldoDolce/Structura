import { useState } from "react";

import { useLocation, useNavigate, useParams } from "react-router-dom";

import { useDepot } from "@/app/depot-admin";
import { useSessionCourante } from "@/app/session-admin";
import { EtatErreur, EtatInterdit, EtatVide, SqueletteFormulaire } from "@/components/etat";
import { Bouton, Panneau } from "@/components/ui";
import { formatDate, formatFcfa } from "@/lib/formatage";
import { useRessource } from "@/hooks/use-ressource";
import { cheminAdmin } from "@/navigation/chemins";
import { ErreurRepository } from "@/repositories/erreur-repository";

import { capacitesLeads } from "./capacites";
import { BadgeStatutLead } from "./badge-statut-lead";
import { FormulaireLead } from "./formulaire-lead";
import { valeursDepuisLead, versSaisieLead } from "./valeurs-formulaire-lead";

import type { ValeursFormulaireLead } from "./valeurs-formulaire-lead";
import type { Lead } from "@/schemas/leads";

interface DonneesEdition {
  lead: Lead | null;
}

export function EcranLeadEdition() {
  const depot = useDepot();
  const session = useSessionCourante();
  const naviguer = useNavigate();
  const location = useLocation();
  const { leadId = "" } = useParams();
  const [tentative, setTentative] = useState(0);

  const capacites = capacitesLeads(session.utilisateur.role);

  const etat = useRessource<DonneesEdition>(
    () =>
      capacites.lire
        ? depot.listLeads().then((leads) => ({
            lead: leads.find((lead) => lead.id === leadId) ?? null,
          }))
        : Promise.reject(
            new ErreurRepository(
              "FORBIDDEN",
              "Ce rôle n'a pas le droit de lire les leads."
            )
          ),
    [depot, capacites.lire, leadId, tentative]
  );

  const lead = etat.statut === "succes" ? etat.donnees.lead : null;

  let titreEcran = capacites.modifier ? "Modifier le lead" : "Consulter le lead";
  let descriptionEcran = etat.statut === "chargement" ? "Lecture de la fiche." : "";

  if (etat.statut === "succes") {
    if (lead === null) {
      titreEcran = "Lead introuvable";
    } else if (lead.statut === "CONVERTI") {
      descriptionEcran = `« ${lead.reference} » — converti le ${formatDate(lead.derniereActivite ?? lead.misAJourLe)}.`;
    } else {
      descriptionEcran = `« ${lead.reference} » — dernière activité le ${formatDate(lead.derniereActivite ?? lead.misAJourLe)}.`;
    }
  }

  function revenir(): void {
    naviguer({ pathname: cheminAdmin("/leads"), search: location.search });
  }

  async function enregistrer(valeurs: ValeursFormulaireLead): Promise<void> {
    if (lead === null || !capacites.modifier) {
      return;
    }

    await depot.updateLead(lead.id, versSaisieLead(valeurs));
    revenir();
  }

  return (
    <>
      <header className="mb-7">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-encre text-2xl leading-tight font-semibold tracking-tight">
            {titreEcran}
          </h1>
          {lead !== null ? <BadgeStatutLead statut={lead.statut} /> : null}
        </div>
        <p className="text-encre-2 mt-1 min-h-5 text-sm text-pretty">
          {descriptionEcran}
        </p>
      </header>

      <p
        role="status"
        aria-live="polite"
        className="text-encre-2 mb-4 min-h-5 text-sm text-pretty empty:mb-0"
      >
        {etat.statut === "chargement" ? "Chargement du formulaire" : ""}
      </p>

      {etat.statut === "chargement" ? <SqueletteFormulaire /> : null}

      {etat.statut === "erreur" ? (
        <EtatErreur
          erreur={etat.erreur}
          relance={() => setTentative((compteur) => compteur + 1)}
        />
      ) : null}

      {etat.statut === "interdit" ? (
        <EtatInterdit retour={() => naviguer(cheminAdmin("/"))} />
      ) : null}

      {etat.statut === "succes" && lead === null ? (
        <EtatVide
          titre="Aucun lead à cette adresse"
          message="Cette adresse ne correspond à aucun lead. Il a peut-être été supprimé, ou le lien est incomplet."
          action={
            <Bouton variante="secondaire" onClick={revenir}>
              Retour aux leads
            </Bouton>
          }
        />
      ) : null}

      {etat.statut === "succes" &&
      lead !== null &&
      lead.statut === "CONVERTI" ? (
        <Panneau titre="Lead converti">
          <div className="flex flex-col gap-3 p-4">
            <p className="text-encre text-sm text-pretty">
              {`« ${lead.nom} » a été converti le ${formatDate(lead.derniereActivite ?? lead.misAJourLe)}. Une fiche convertie ne se modifie plus : elle garde l'historique de la relation commerciale.`}
            </p>
            <dl className="border-ligne grid grid-cols-2 gap-x-4 gap-y-2 border-t pt-3 text-sm">
              <dt className="text-encre-2">Score</dt>
              <dd className="text-encre text-right tabular-nums">{`${lead.score}/100`}</dd>
              <dt className="text-encre-2">Budget</dt>
              <dd className="text-encre text-right tabular-nums">
                {lead.budget === null ? "—" : formatFcfa(lead.budget)}
              </dd>
              <dt className="text-encre-2">Ville</dt>
              <dd className="text-encre text-right">{lead.ville ?? "—"}</dd>
            </dl>
            <div>
              <Bouton variante="secondaire" onClick={revenir}>
                Retour aux leads
              </Bouton>
            </div>
          </div>
        </Panneau>
      ) : null}

      {etat.statut === "succes" &&
      lead !== null &&
      lead.statut !== "CONVERTI" &&
      !capacites.modifier ? (
        <EtatInterdit retour={() => naviguer(cheminAdmin("/"))} />
      ) : null}

      {etat.statut === "succes" &&
      lead !== null &&
      lead.statut !== "CONVERTI" &&
      capacites.modifier ? (
        <FormulaireLead
          key={lead.id}
          mode="edition"
          valeursInitiales={valeursDepuisLead(lead)}
          statutActuel={lead.statut}
          scoreActuel={lead.score}
          onEnregistrer={enregistrer}
          onAnnuler={revenir}
        />
      ) : null}
    </>
  );
}
