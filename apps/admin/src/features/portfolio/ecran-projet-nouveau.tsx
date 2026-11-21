import { useState } from "react";

import { useNavigate } from "react-router-dom";

import { useDepot } from "@/app/depot-admin";
import { useSessionCourante } from "@/app/session-admin";
import { EtatErreur, EtatInterdit, SqueletteFormulaire } from "@/components/etat";
import { useRessource } from "@/hooks/use-ressource";
import { cheminAdmin } from "@/navigation/chemins";
import { ErreurRepository } from "@/repositories/erreur-repository";

import { capacitesPortfolio } from "./capacites";
import { chargerDonneesFormulaireProjet } from "./donnees-formulaire";
import { FormulaireProjet } from "./formulaire-projet";
import { valeursProjetVierges, versSaisieProjet } from "./valeurs-formulaire-projet";

import type { ValeursFormulaireProjet } from "./valeurs-formulaire-projet";

/**
 * Création d'un projet du portfolio.
 *
 * Le formulaire n'est monté qu'une fois le référentiel, la médiathèque et les
 * contenus lus : un sélecteur vide obligerait à recharger la page pour créer,
 * ou pire, à saisir un identifiant. Un projet naît toujours en brouillon
 * (N17) ; la publication se fait depuis la liste, sur une version enregistrée.
 *
 * La création revient à la liste **complète** : un brouillon ne doit pas se
 * cacher derrière un filtre laissé par une visite précédente, ce qui ferait
 * croire à un échec.
 */
export function EcranProjetNouveau() {
  const depot = useDepot();
  const session = useSessionCourante();
  const naviguer = useNavigate();
  const [tentative, setTentative] = useState(0);

  const capacites = capacitesPortfolio(session.utilisateur.role);

  const etat = useRessource(
    () =>
      capacites.creer
        ? chargerDonneesFormulaireProjet(depot, capacites)
        : Promise.reject(
            new ErreurRepository("FORBIDDEN", "Ce rôle ne peut pas créer de projet.")
          ),
    [depot, capacites.creer, capacites.lireMedias, capacites.lireContenus, tentative]
  );

  async function enregistrer(valeurs: ValeursFormulaireProjet): Promise<void> {
    await depot.createProjetPortfolio(versSaisieProjet(valeurs));
    naviguer(cheminAdmin("/contenu/portfolio"));
  }

  return (
    <>
      <header className="mb-7">
        <h1 className="text-encre text-2xl leading-tight font-semibold tracking-tight">
          Nouveau projet
        </h1>
        <p className="text-encre-2 mt-1 text-sm text-pretty">
          Le projet naît en brouillon : il ne sera publiable qu'après enregistrement et choix d'une
          couverture.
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
        <EtatErreur erreur={etat.erreur} relance={() => setTentative((compteur) => compteur + 1)} />
      ) : null}

      {etat.statut === "interdit" ? (
        <EtatInterdit retour={() => naviguer(cheminAdmin("/"))} />
      ) : null}

      {etat.statut === "succes" ? (
        <FormulaireProjet
          mode="creation"
          valeursInitiales={valeursProjetVierges()}
          references={etat.donnees.references}
          medias={etat.donnees.medias}
          contenus={etat.donnees.contenus}
          capacites={capacites}
          statutActuel={null}
          onEnregistrer={enregistrer}
          onAnnuler={() => naviguer(cheminAdmin("/contenu/portfolio"))}
        />
      ) : null}
    </>
  );
}
