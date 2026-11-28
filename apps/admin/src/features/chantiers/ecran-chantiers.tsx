import { useMemo } from "react";

import { useNavigate, useSearchParams } from "react-router-dom";

import { useDepot } from "@/app/depot-admin";
import { useSessionCourante } from "@/app/session-admin";
import {
  EtatErreur,
  EtatInterdit,
  EtatVide,
  SqueletteListe,
} from "@/components/etat";
import { Bouton, Cartouche } from "@/components/ui";
import { filtrerChantiers } from "@/domaine/chantiers";
import { formatFcfa, formatNombre } from "@/lib/formatage";
import { cheminAdmin } from "@/navigation/chemins";
import { FILTRES_CHANTIERS_VIDES } from "@/schemas/chantier";

import { BarreFiltresChantiers } from "./barre-filtres";
import { ecrireFiltresChantiers, lireFiltresChantiers } from "./filtres-url";
import { TableChantiers } from "./table-chantiers";
import { useChantiersEcran } from "./use-chantiers-ecran";

import type { EtatRessource } from "@/hooks/use-ressource";
import type { MesureCartouche } from "@/components/ui";
import type { CapacitesChantiers } from "./capacites";
import type { Chantier, FiltresChantiers } from "@/schemas/chantier";

/**
 * Liste des chantiers (cahier §27).
 *
 * L’administration supervise, le chef de projet ouvre le même dossier avec des
 * capacités opérationnelles. Aucune création ici : un chantier naît d’un projet
 * accepté, pas d’un formulaire administratif.
 */
export function EcranChantiers() {
  const depot = useDepot();
  const session = useSessionCourante();
  const [parametres, setParametres] = useSearchParams();
  const { etat, chantiers, capacites, recharger } = useChantiersEcran(
    depot,
    session.utilisateur.role
  );

  const requete = parametres.toString();
  const filtres = useMemo(() => lireFiltresChantiers(requete), [requete]);
  const visibles = useMemo(
    () => filtrerChantiers(chantiers, filtres),
    [chantiers, filtres]
  );

  function changerFiltres(nouveaux: FiltresChantiers): void {
    setParametres(ecrireFiltresChantiers(nouveaux), { replace: true });
  }

  return (
    <>
      <header className="mb-7">
        <h1 className="text-encre text-2xl leading-tight font-semibold tracking-tight">
          Chantiers
        </h1>
        <p className="text-encre-2 mt-1 text-sm text-pretty">
          Supervision des opérations : phase, avancement, budget et planning.
          Le chef de projet agit sur les tâches et le journal ; la finance reste
          réservée à l’administration.
        </p>
      </header>

      <p
        role="status"
        aria-live="polite"
        className="text-encre-2 mb-4 min-h-5 text-sm text-pretty empty:mb-0"
      >
        {etat.statut === "chargement" ? "Chargement des chantiers" : ""}
      </p>

      <Contenu
        etat={etat}
        chantiers={chantiers}
        visibles={visibles}
        filtres={filtres}
        capacites={capacites}
        onChangementFiltres={changerFiltres}
        onRecharger={recharger}
      />
    </>
  );
}

interface ProprietesContenu {
  etat: EtatRessource<Chantier[]>;
  chantiers: Chantier[];
  visibles: Chantier[];
  filtres: FiltresChantiers;
  capacites: CapacitesChantiers;
  onChangementFiltres: (filtres: FiltresChantiers) => void;
  onRecharger: () => void;
}

function Contenu({
  etat,
  chantiers,
  visibles,
  filtres,
  capacites,
  onChangementFiltres,
  onRecharger,
}: ProprietesContenu) {
  const naviguer = useNavigate();

  switch (etat.statut) {
    case "chargement":
      return <SqueletteListe />;
    case "erreur":
      return <EtatErreur erreur={etat.erreur} relance={onRecharger} />;
    case "interdit":
      return <EtatInterdit retour={() => naviguer(cheminAdmin("/"))} />;
    case "succes":
      return (
        <div className="flex flex-col gap-4">
          <Cartouche
            reference="Chantiers"
            statut={libelleStatut(chantiers.length)}
            misAJour={dernierEcrit(chantiers)}
            mesures={mesuresDe(chantiers)}
            note={
              capacites.voirFinance
                ? "Le budget est une projection de supervision ; les dépenses détaillées restent dans chaque dossier."
                : "Les dépenses détaillées sont réservées à l’administration ; ce dossier reste opérationnel."
            }
          />

          {chantiers.length === 0 ? (
            <EtatVide
              titre="Aucun chantier pour l’instant"
              message="Les chantiers apparaissent ici dès qu’un projet est accepté."
            />
          ) : (
            <>
              <BarreFiltresChantiers
                filtres={filtres}
                resultats={visibles.length}
                total={chantiers.length}
                onChangement={onChangementFiltres}
              />

              {visibles.length === 0 ? (
                <EtatVide
                  titre="Aucun chantier ne correspond à ces filtres"
                  message="D’autres chantiers existent. Réinitialisez les filtres pour les retrouver."
                  action={
                    <Bouton
                      variante="secondaire"
                      onClick={() => onChangementFiltres(FILTRES_CHANTIERS_VIDES)}
                    >
                      Réinitialiser les filtres
                    </Bouton>
                  }
                />
              ) : (
                <TableChantiers chantiers={visibles} />
              )}
            </>
          )}
        </div>
      );
  }
}

function libelleStatut(total: number): string {
  if (total === 0) {
    return "Aucun chantier";
  }
  return `${total} chantiers`;
}

function dernierEcrit(chantiers: Chantier[]): string | null {
  return chantiers.reduce<string | null>(
    (derniere, chantier) =>
      derniere === null || chantier.misAJourLe > derniere
        ? chantier.misAJourLe
        : derniere,
    null
  );
}

function mesuresDe(chantiers: Chantier[]): MesureCartouche[] {
  const enCours = chantiers.filter((chantier) => chantier.phase !== "LIVRAISON");
  const livres = chantiers.length - enCours.length;
  const avancementMoyen =
    enCours.length === 0
      ? 0
      : Math.round(
          enCours.reduce(
            (total, chantier) => total + chantier.pourcentageAvancement,
            0
          ) / enCours.length
        );
  const budget = chantiers.reduce(
    (total, chantier) => total + (chantier.budgetTotal ?? 0),
    0
  );

  return [
    { libelle: "En cours", valeur: formatNombre(enCours.length) },
    { libelle: "Livrés", valeur: formatNombre(livres) },
    { libelle: "Avancement moyen", valeur: `${avancementMoyen} %` },
    { libelle: "Budget suivi", valeur: formatFcfa(budget) },
  ];
}
