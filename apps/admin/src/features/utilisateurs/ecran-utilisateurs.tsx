import { useMemo, useState } from "react";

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
import { Bouton, Cartouche, Panneau } from "@/components/ui";
import {
  dernierEcrit,
  filtrerUtilisateurs,
  mesuresUtilisateurs,
} from "@/domaine/utilisateurs";
import { useRessource } from "@/hooks/use-ressource";
import { cheminAdmin } from "@/navigation/chemins";
import { ErreurRepository } from "@/repositories/erreur-repository";
import { FILTRES_UTILISATEURS_VIDES } from "@/schemas/utilisateurs";

import { BarreFiltresUtilisateurs } from "./barre-filtres";
import { capacitesUtilisateurs } from "./capacites";
import {
  ecrireFiltresUtilisateurs,
  filtresUtilisateursActifs,
  lireFiltresUtilisateurs,
} from "./filtres-url";
import { TableUtilisateurs } from "./table-utilisateurs";

import type { MesureCartouche } from "@/components/ui";
import type { EtatRessource } from "@/hooks/use-ressource";
import type { FiltresUtilisateurs, UtilisateurGestion } from "@/schemas/utilisateurs";

const UTILISATEURS_VIDES: readonly UtilisateurGestion[] = [];

/**
 * Annuaire des comptes (cahier §28).
 *
 * La page lit les filtres dans l'adresse, demande l'annuaire une fois, puis
 * délègue l'affichage. Aucune création depuis le back-office : l'inscription
 * reste le seul chemin d'entrée, et le bouton absent évite une promesse que
 * le service ne tient pas.
 */
export function EcranUtilisateurs() {
  const depot = useDepot();
  const session = useSessionCourante();
  const capacites = capacitesUtilisateurs(session.utilisateur);
  const [parametres, setParametres] = useSearchParams();
  const [tentative, setTentative] = useState(0);

  const etat = useRessource(
    () =>
      capacites.lire
        ? depot.listUtilisateurs()
        : Promise.reject(
            new ErreurRepository(
              "FORBIDDEN",
              "Ce rôle n'a pas le droit de consulter l'annuaire."
            )
          ),
    [depot, tentative, capacites.lire]
  );

  const requete = parametres.toString();
  const filtres = useMemo(() => lireFiltresUtilisateurs(requete), [requete]);
  const donnees = etat.statut === "succes" ? etat.donnees : null;
  const utilisateurs = useMemo(
    () => donnees ?? UTILISATEURS_VIDES,
    [donnees]
  );
  const visibles = useMemo(
    () => filtrerUtilisateurs(utilisateurs, filtres),
    [utilisateurs, filtres]
  );

  function changerFiltres(nouveaux: FiltresUtilisateurs): void {
    setParametres(ecrireFiltresUtilisateurs(nouveaux), { replace: true });
  }

  return (
    <>
      <header className="mb-7">
        <h1 className="text-encre text-2xl leading-tight font-semibold tracking-tight">
          Utilisateurs
        </h1>
        <p className="text-encre-2 mt-1 text-sm text-pretty">
          Annuaire des comptes, des rôles et des accès. Chaque écriture est
          revérifiée par le service : masquer une action ne protège rien.
        </p>
      </header>

      <Annonce
        texte={
          etat.statut === "chargement" ? "Chargement des utilisateurs" : ""
        }
      />

      <Contenu
        etat={etat}
        utilisateurs={utilisateurs}
        visibles={visibles}
        filtres={filtres}
        onChangementFiltres={changerFiltres}
        onRecharger={() => setTentative((compteur) => compteur + 1)}
      />
    </>
  );
}

interface ProprietesContenu {
  etat: EtatRessource<UtilisateurGestion[]>;
  utilisateurs: readonly UtilisateurGestion[];
  visibles: readonly UtilisateurGestion[];
  filtres: FiltresUtilisateurs;
  onChangementFiltres: (filtres: FiltresUtilisateurs) => void;
  onRecharger: () => void;
}

function Contenu({
  etat,
  utilisateurs,
  visibles,
  filtres,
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
            reference="Utilisateurs"
            statut={libelleTotal(utilisateurs.length)}
            misAJour={dernierEcrit(utilisateurs)}
            mesures={mesuresDe(utilisateurs)}
            note="La révocation est douce : la fiche et l’historique restent consultables, et l’accès peut être rétabli."
          />

          {utilisateurs.length === 0 ? (
            <EtatVide
              titre="Aucun compte pour l’instant"
              message="Les comptes apparaissent ici dès la première inscription. La création reste à l’inscription, jamais au back-office."
            />
          ) : (
            <>
              <Panneau titre="Filtrer l’annuaire">
                <div className="p-4">
                  <BarreFiltresUtilisateurs
                    filtres={filtres}
                    onChangement={onChangementFiltres}
                    onReinitialiser={() => onChangementFiltres(FILTRES_UTILISATEURS_VIDES)}
                  />
                </div>
              </Panneau>

              {visibles.length === 0 ? (
                <EtatVide
                  titre="Aucun compte ne correspond à ces filtres"
                  message="Élargissez la recherche ou retirez un filtre pour retrouver l’annuaire complet."
                  action={
                    filtresUtilisateursActifs(filtres) ? (
                      <Bouton
                        variante="secondaire"
                        onClick={() => onChangementFiltres(FILTRES_UTILISATEURS_VIDES)}
                      >
                        Réinitialiser les filtres
                      </Bouton>
                    ) : undefined
                  }
                />
              ) : (
                <TableUtilisateurs
                  utilisateurs={visibles}
                  total={utilisateurs.length}
                />
              )}
            </>
          )}
        </div>
      );
  }
}

function libelleTotal(total: number): string {
  if (total === 0) {
    return "Aucun compte";
  }
  return `${total} compte${total > 1 ? "s" : ""}`;
}

function mesuresDe(utilisateurs: readonly UtilisateurGestion[]): MesureCartouche[] {
  const mesures = mesuresUtilisateurs(utilisateurs);

  return [
    { libelle: "Actifs", valeur: String(mesures.actifs) },
    { libelle: "Invités", valeur: String(mesures.invites) },
    { libelle: "Révoqués", valeur: String(mesures.revoques) },
  ];
}
