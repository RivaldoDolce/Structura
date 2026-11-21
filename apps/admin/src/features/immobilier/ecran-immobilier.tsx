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
import { filtrerBiens } from "@/domaine/immobilier";
import { cheminAdmin } from "@/navigation/chemins";
import { FILTRES_BIENS_VIDES } from "@/schemas/immobilier";

import { BarreFiltresBiens } from "./barre-filtres";
import { actionsLignePossibles } from "./capacites";
import { ecrireFiltresBiens, lireFiltresBiens } from "./filtres-url";
import { TableBiens } from "./table-biens";
import { useBiensEcran } from "./use-biens-ecran";

import type { ActionsBiens, DonneesBiens } from "./use-biens-ecran";
import type { CapacitesImmobilier } from "./capacites";
import type { EtatRessource } from "@/hooks/use-ressource";
import type { FiltresBiens, BienImmobilier } from "@/schemas/immobilier";
import type { MesureCartouche } from "@/components/ui";

export function EcranImmobilier() {
  const depot = useDepot();
  const session = useSessionCourante();
  const role = session.utilisateur.role;
  const [parametres, setParametres] = useSearchParams();

  const { etat, biens, capacites, annonce, recharger, actions } =
    useBiensEcran(depot, role);

  const requete = parametres.toString();
  const filtres = useMemo(() => lireFiltresBiens(requete), [requete]);
  const visibles = useMemo(() => filtrerBiens(biens, filtres), [
    biens,
    filtres,
  ]);

  function changerFiltres(nouveaux: FiltresBiens): void {
    setParametres(ecrireFiltresBiens(nouveaux), { replace: true });
  }

  return (
    <>
      <header className="mb-7">
        <h1 className="text-encre text-2xl leading-tight font-semibold tracking-tight">
          Immobilier
        </h1>
        <p className="text-encre-2 mt-1 text-sm text-pretty">
          Annonces de vente et de location : référence, type, localisation,
          surface, prix en FCFA et couverture. Un bien naît en brouillon ; il ne
          sera publiable qu'après enregistrement et choix d'une couverture.
        </p>
      </header>

      <Annonce
        texte={
          annonce ??
          (etat.statut === "chargement" ? "Chargement des annonces" : "")
        }
      />

      <Contenu
        etat={etat}
        biens={biens}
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
  etat: EtatRessource<DonneesBiens>;
  biens: BienImmobilier[];
  visibles: BienImmobilier[];
  filtres: FiltresBiens;
  capacites: CapacitesImmobilier;
  actions: ActionsBiens;
  onChangementFiltres: (filtres: FiltresBiens) => void;
  onRecharger: () => void;
}

function Contenu({
  etat,
  biens,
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
            reference="Immobilier"
            statut={libelleStatut(biens.length)}
            misAJour={dernierEcrit(biens)}
            mesures={mesuresDe(biens)}
            note="Le site public n'est pas branché : publier enregistre un statut, pas encore une page d'annonces."
          />

          {biens.length === 0 ? (
            <EtatVide
              titre="Aucun bien pour l'instant"
              message={
                "Le catalogue immobilier est vide. Créez un premier bien pour le proposer aux annonces."
              }
              action={
                capacites.creer ? (
                  <Bouton
                    variante="primaire"
                    onClick={() =>
                      naviguer(cheminAdmin("/catalogue/immobilier/nouveau"))
                    }
                  >
                    Créer un bien
                  </Bouton>
                ) : undefined
              }
            />
          ) : (
            <>
              <BarreFiltresBiens
                filtres={filtres}
                resultats={visibles.length}
                total={biens.length}
                onChangement={onChangementFiltres}
              />

              {visibles.length === 0 ? (
                <EtatVide
                  titre="Aucun bien ne correspond à ces filtres"
                  message={
                    "D'autres biens existent. Réinitialisez les filtres pour les retrouver."
                  }
                  action={
                    <Bouton
                      variante="secondaire"
                      onClick={() => onChangementFiltres(FILTRES_BIENS_VIDES)}
                    >
                      Réinitialiser les filtres
                    </Bouton>
                  }
                />
              ) : (
                <TableBiens
                  biens={visibles}
                  medias={etat.donnees.medias}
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
    return "Aucun bien";
  }
  return `${total} bien${total > 1 ? "s" : ""}`;
}

function dernierEcrit(biens: BienImmobilier[]): string | null {
  return biens.reduce<string | null>(
    (derniere, bien) =>
      derniere === null || bien.misAJourLe > derniere ? bien.misAJourLe : derniere,
    null
  );
}

function mesuresDe(biens: BienImmobilier[]): MesureCartouche[] {
  const compter = (statut: BienImmobilier["statut"]) =>
    biens.filter((bien) => bien.statut === statut).length;
  const ventes = biens.reduce((total, bien) => total + bien.nbVentes, 0);

  return [
    { libelle: "Brouillons", valeur: String(compter("BROUILLON")) },
    { libelle: "Publiés", valeur: String(compter("PUBLIE")) },
    { libelle: "Archivés", valeur: String(compter("ARCHIVE")) },
    { libelle: "Ventes", valeur: String(ventes) },
  ];
}
