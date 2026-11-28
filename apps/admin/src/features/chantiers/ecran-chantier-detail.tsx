import { useNavigate, useParams } from "react-router-dom";

import { useDepot } from "@/app/depot-admin";
import { useSessionCourante } from "@/app/session-admin";
import {
  EtatErreur,
  EtatInterdit,
  EtatIntrouvable,
  SqueletteFormulaire,
} from "@/components/etat";
import { cheminAdmin } from "@/navigation/chemins";

import { DepensesChantier } from "./depenses-chantier";
import { FicheChantier } from "./fiche-chantier";
import { JournalChantier } from "./journal-chantier";
import { PanneauxDossier } from "./panneaux-dossier";
import { TableTaches } from "./table-taches";
import { useDossierChantier } from "./use-dossier-chantier";

/**
 * Dossier complet d’un chantier (cahier §27).
 *
 * Une seule adresse porte le contexte opérationnel : phase, tâches, journal,
 * dépenses et sous-dossiers. La finance n’est montée que si le rôle la porte ;
 * le chef de projet voit le reste du dossier sans jamais recevoir les montants.
 */
export function EcranChantierDetail() {
  const depot = useDepot();
  const session = useSessionCourante();
  const naviguer = useNavigate();
  const { chantierId = "" } = useParams();

  const { etat, dossier, capacites, annonce, recharger, actions } =
    useDossierChantier(depot, session.utilisateur.role, chantierId);

  return (
    <>
      <p
        role="status"
        aria-live="polite"
        className="text-encre-2 mb-4 min-h-5 text-sm text-pretty empty:mb-0"
      >
        {annonce ??
          (etat.statut === "chargement" ? "Chargement du chantier" : "")}
      </p>

      {etat.statut === "chargement" ? <SqueletteFormulaire /> : null}

      {etat.statut === "erreur" && etat.erreur.code === "NOT_FOUND" ? (
        <EtatIntrouvable retour={() => naviguer(cheminAdmin("/chantiers"))} />
      ) : null}

      {etat.statut === "erreur" && etat.erreur.code !== "NOT_FOUND" ? (
        <EtatErreur erreur={etat.erreur} relance={recharger} />
      ) : null}

      {etat.statut === "interdit" ? (
        <EtatInterdit retour={() => naviguer(cheminAdmin("/"))} />
      ) : null}

      {etat.statut === "succes" && dossier === null ? (
        <EtatIntrouvable retour={() => naviguer(cheminAdmin("/chantiers"))} />
      ) : null}

      {etat.statut === "succes" && dossier !== null ? (
        <div className="flex flex-col gap-4">
          <FicheChantier
            chantier={dossier.chantier}
            capacites={capacites}
            actions={actions}
          />

          <TableTaches
            taches={dossier.taches}
            capacites={capacites}
            actions={actions}
          />

          <div className="grid gap-4 xl:grid-cols-2">
            <JournalChantier
              entrees={dossier.journal}
              peutEcrire={capacites.modifierChantier}
              actions={actions}
            />

            {capacites.voirFinance ? (
              <DepensesChantier
                depenses={dossier.depenses}
                actions={actions}
              />
            ) : null}
          </div>

          <PanneauxDossier
            equipes={dossier.equipes}
            rapports={dossier.rapports}
            approvisionnements={dossier.approvisionnements}
            incidents={dossier.incidents}
            documents={dossier.documents}
          />
        </div>
      ) : null}
    </>
  );
}
