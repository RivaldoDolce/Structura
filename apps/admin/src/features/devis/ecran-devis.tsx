import { useMemo } from "react";

import { useNavigate, useSearchParams } from "react-router-dom";

import { useDepot } from "@/app/depot-admin";
import { useSessionCourante } from "@/app/session-admin";
import {
  Annonce,
  EtatErreur,
  EtatInterdit,
  EtatVide,
  SqueletteListe,
} from "@/components/etat";
import { Bouton, Cartouche } from "@/components/ui";
import { filtrerDevis } from "@/domaine/devis";
import { cheminAdmin } from "@/navigation/chemins";
import { FILTRES_DEVIS_VIDES } from "@/schemas/devis";

import { BarreFiltresDevis } from "./barre-filtres";
import { actionsLignePossibles } from "./capacites";
import { ecrireFiltresDevis, lireFiltresDevis } from "./filtres-url";
import { TableDevis } from "./table-devis";
import { useDevisEcran } from "./use-devis-ecran";

import type { CapacitesDevis } from "./capacites";
import type { ActionsDevis, DonneesDevis } from "./use-devis-ecran";
import type { MesureCartouche } from "@/components/ui";
import type { EtatRessource } from "@/hooks/use-ressource";
import type { Devis, FiltresDevis } from "@/schemas/devis";

/**
 * Liste des devis (cahier §25).
 *
 * La page lit les filtres de l'adresse, charge les devis une seule fois via
 * `useDevisEcran`, puis délègue l'affichage. Les transitions sont appliquées
 * par le hook : la ligne renvoyée par le service remplace la sienne, sans
 * recharger toute la table.
 */
export function EcranDevis() {
  const depot = useDepot();
  const session = useSessionCourante();
  const role = session.utilisateur.role;
  const [parametres, setParametres] = useSearchParams();

  const { etat, devis, capacites, annonce, recharger, actions } = useDevisEcran(
    depot,
    role
  );

  const requete = parametres.toString();
  const filtres = useMemo(() => lireFiltresDevis(requete), [requete]);
  const visibles = useMemo(() => filtrerDevis(devis, filtres), [devis, filtres]);

  function changerFiltres(nouveaux: FiltresDevis): void {
    setParametres(ecrireFiltresDevis(nouveaux), { replace: true });
  }

  return (
    <>
      <header className="mb-7">
        <h1 className="text-encre text-2xl leading-tight font-semibold tracking-tight">
          Devis
        </h1>
        <p className="text-encre-2 mt-1 text-sm text-pretty">
          Propositions commerciales datées : montant estimé, montant final
          négocié, échéance et PDF. La qualification et l'acceptation sont des
          décisions explicites, jamais un effet de bord d'un formulaire.
        </p>
      </header>

      <Annonce
        texte={
          annonce ??
          (etat.statut === "chargement" ? "Chargement des devis" : "")
        }
      />

      <Contenu
        etat={etat}
        devis={devis}
        visibles={visibles}
        filtres={filtres}
        capacites={capacites}
        actions={actions}
        onChangementFiltres={changerFiltres}
        onRecharger={recharger}
      />
    </>
  );
}

interface ProprietesContenu {
  etat: EtatRessource<DonneesDevis>;
  devis: Devis[];
  visibles: Devis[];
  filtres: FiltresDevis;
  capacites: CapacitesDevis;
  actions: ActionsDevis;
  onChangementFiltres: (filtres: FiltresDevis) => void;
  onRecharger: () => void;
}

function Contenu({
  etat,
  devis,
  visibles,
  filtres,
  capacites,
  actions,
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
            reference="Devis"
            statut={libelleStatut(devis.length)}
            misAJour={dernierEcrit(devis)}
            mesures={mesuresDe(devis)}
            note="Le tunnel public /devis reste ouvert sans connexion : cette liste ne fait qu'en suivre les propositions."
          />

          {devis.length === 0 ? (
            <EtatVide
              titre="Aucun devis pour l'instant"
              message="Les devis apparaissent ici dès qu'une proposition est créée depuis le site ou le back-office."
              action={
                capacites.creer ? (
                  <Bouton
                    variante="primaire"
                    onClick={() => naviguer(cheminAdmin("/devis/nouveau"))}
                  >
                    Créer un devis
                  </Bouton>
                ) : undefined
              }
            />
          ) : (
            <>
              <BarreFiltresDevis
                filtres={filtres}
                resultats={visibles.length}
                total={devis.length}
                onChangement={onChangementFiltres}
              />

              {visibles.length === 0 ? (
                <EtatVide
                  titre="Aucun devis ne correspond à ces filtres"
                  message="D'autres devis existent. Réinitialisez les filtres pour les retrouver."
                  action={
                    <Bouton
                      variante="secondaire"
                      onClick={() => onChangementFiltres(FILTRES_DEVIS_VIDES)}
                    >
                      Réinitialiser les filtres
                    </Bouton>
                  }
                />
              ) : (
                <TableDevis
                  devis={visibles}
                  capacites={capacites}
                  actions={actions}
                  colonneActions={actionsLignePossibles(capacites)}
                />
              )}
            </>
          )}
        </div>
      );
  }
}

function libelleStatut(total: number): string {
  if (total === 0) {
    return "Aucun devis";
  }
  return `${total} devis`;
}

function dernierEcrit(devis: Devis[]): string | null {
  return devis.reduce<string | null>(
    (derniere, fiche) =>
      derniere === null || fiche.misAJourLe > derniere
        ? fiche.misAJourLe
        : derniere,
    null
  );
}

function mesuresDe(devis: Devis[]): MesureCartouche[] {
  const compter = (statut: Devis["statut"]) =>
    devis.filter((fiche) => fiche.statut === statut).length;

  return [
    { libelle: "Reçus", valeur: String(compter("RECU")) },
    { libelle: "Qualifiés", valeur: String(compter("QUALIFIE")) },
    { libelle: "En cours", valeur: String(compter("EN_COURS")) },
    { libelle: "Acceptés", valeur: String(compter("ACCEPTE")) },
  ];
}
