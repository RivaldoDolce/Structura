import { useState } from "react";

import { useNavigate } from "react-router-dom";

import { useDepot } from "@/app/depot-admin";
import { useSessionCourante } from "@/app/session-admin";
import { EtatErreur, EtatInterdit, SqueletteFormulaire } from "@/components/etat";
import { useRessource } from "@/hooks/use-ressource";
import { cheminAdmin } from "@/navigation/chemins";
import { ErreurRepository } from "@/repositories/erreur-repository";

import { capacitesLeads } from "./capacites";
import { FormulaireLead } from "./formulaire-lead";
import { valeursLeadVierges, versSaisieCreationLead } from "./valeurs-formulaire-lead";

import type { ValeursFormulaireLead } from "./valeurs-formulaire-lead";

export function EcranLeadNouveau() {
  const depot = useDepot();
  const session = useSessionCourante();
  const naviguer = useNavigate();
  const [tentative, setTentative] = useState(0);

  const capacites = capacitesLeads(session.utilisateur.role);

  const etat = useRessource(
    () =>
      capacites.creer
        ? Promise.resolve({ leads: [] })
        : Promise.reject(
            new ErreurRepository(
              "FORBIDDEN",
              "Ce rôle ne peut pas créer de lead."
            )
          ),
    [depot, capacites.creer, tentative]
  );

  async function enregistrer(valeurs: ValeursFormulaireLead): Promise<void> {
    await depot.createLead(versSaisieCreationLead(valeurs));
    naviguer(cheminAdmin("/leads"));
  }

  return (
    <>
      <header className="mb-7">
        <h1 className="text-encre text-2xl leading-tight font-semibold tracking-tight">
          Nouveau lead
        </h1>
        <p className="text-encre-2 mt-1 text-sm text-pretty">
          Le lead est créé en statut nouveau. Il pourra être qualifié par la suite.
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

      {etat.statut === "succes" ? (
        <FormulaireLead
          mode="creation"
          valeursInitiales={valeursLeadVierges()}
          statutActuel={null}
          scoreActuel={null}
          onEnregistrer={enregistrer}
          onAnnuler={() => naviguer(cheminAdmin("/leads"))}
        />
      ) : null}
    </>
  );
}
